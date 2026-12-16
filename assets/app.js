/* FitCheck — application bootstrap, routing and event delegation. */
(function () {
  'use strict';

  var FC = window.FC = window.FC || {};
  var S = FC.store;
  var UI = FC.ui;

  var viewEl = null;
  var currentView = 'landing';
  var knownViews = ['landing', 'dashboard', 'program', 'logbook', 'progress', 'session'];
  var suppressHash = false;

  function validView(view) {
    var state = S.get();
    if (!state.program) return 'landing';
    if (knownViews.indexOf(view) === -1) return 'dashboard';
    if (view === 'landing') return 'dashboard';
    if (view === 'session' && !state.activeSession) return 'dashboard';
    return view;
  }

  function titleFor(view) {
    var state = S.get();
    var base = 'FitCheck — Science-Based Program Maker & Double Progression Tracker';
    if (view === 'landing') return base;
    if (view === 'dashboard' && state.program) return state.program.name + ' — FitCheck';
    if (view === 'program') return 'Program — FitCheck';
    if (view === 'logbook') return 'Logbook — FitCheck';
    if (view === 'progress') return 'Progress — FitCheck';
    if (view === 'session' && state.activeSession) return state.activeSession.dayName + ' — FitCheck';
    return base;
  }

  function paint(view) {
    if (!viewEl) return;
    var state = S.get();
    currentView = view;
    if (view === 'landing') viewEl.innerHTML = UI.renderLanding();
    else if (view === 'program') viewEl.innerHTML = UI.renderProgram();
    else if (view === 'logbook') viewEl.innerHTML = UI.renderLogbook();
    else if (view === 'progress') viewEl.innerHTML = UI.renderProgress();
    else if (view === 'session') viewEl.innerHTML = FC.session.render();
    else viewEl.innerHTML = UI.renderDashboard();

    UI.syncChrome(view);
    document.title = titleFor(view);

    if (view === 'session') FC.session.mounted();
    else FC.session.unmount();
  }

  function refresh() {
    var state = S.get();
    var previous = currentView;
    var view = validView(currentView);
    paint(view);
    if (view !== previous) {
      try { history.replaceState(null, '', view === 'dashboard' || view === 'landing' ? location.pathname : '#' + view); } catch (err) { /* noop */ }
    }
    return state;
  }

  function navigate(view, updateHash) {
    var target = validView(view);
    paint(target);
    window.scrollTo(0, 0);
    if (updateHash !== false) {
      var nextHash = target === 'dashboard' || target === 'landing' ? location.pathname : '#' + target;
      if (location.hash !== ('#' + target) && location.pathname + location.hash !== nextHash) {
        suppressHash = true;
        try { history.replaceState(null, '', nextHash); } catch (err) { /* noop */ }
        setTimeout(function () { suppressHash = false; }, 0);
      }
    }
  }

  /* ------------------------------------------------------------------------
     Data portability
     ------------------------------------------------------------------------ */
  function exportData() {
    var payload = S.exportPayload();
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    var stamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = 'fitcheck-backup-' + stamp + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    UI.toast('Backup exported as JSON.', 'good');
  }

  function readImport(file) {
    if (!file) return;
    file.text().then(function (text) {
      var raw;
      try { raw = JSON.parse(text); } catch (err) {
        UI.toast('That file is not valid JSON.', 'bad');
        return;
      }
      var incoming = raw && raw.app === 'FitCheck' && raw.state ? raw.state : raw;
      var incomingHistory = incoming && (incoming.workoutHistory || incoming.logs);
      if (!incoming || typeof incoming !== 'object' || (!incoming.program && !Array.isArray(incomingHistory))) {
        UI.toast('No FitCheck program or history found in that backup.', 'bad');
        return;
      }
      var summary = [];
      if (incoming.program && incoming.program.days) summary.push(incoming.program.days.length + ' training days');
      if (Array.isArray(incomingHistory)) summary.push(incomingHistory.length + ' logged sessions');
      UI.confirm({
        title: 'Import this backup?',
        message: 'This replaces the current program, profile, settings and history with the file contents. ' + (summary.length ? 'The file contains ' + summary.join(' and ') + '.' : ''),
        confirmLabel: 'Import backup',
        danger: true,
        onConfirm: function () {
          try {
            S.importPayload(raw);
            var state = S.get();
            S.applyTheme(state.settings.theme);
            UI.closeModal();
            navigate(state.program ? 'dashboard' : 'landing');
            UI.toast('Backup restored.', 'good');
          } catch (err) {
            UI.toast(err.message || 'Could not import that backup.', 'bad');
          }
        }
      });
    }).catch(function () {
      UI.toast('Could not read that file.', 'bad');
    });
  }

  /* ------------------------------------------------------------------------
     Actions
     ------------------------------------------------------------------------ */
  function setUnits(units) {
    var state = S.get();
    if (state.settings.units === units) return;
    S.setUnits(units);
    UI.syncChrome(currentView);
    if (UI.isSettingsOpen()) UI.openSettings();
    else refresh();
  }

  function removeExercise(dayId, exId) {
    var state = S.get();
    var program = state.program;
    if (!program) return;
    var day = program.days.filter(function (d) { return d.id === dayId; })[0];
    if (!day) return;
    var index = day.exercises.findIndex(function (e) { return e.id === exId; });
    var ex = index > -1 ? day.exercises[index] : null;
    if (!ex) return;
    UI.confirm({
      title: 'Remove exercise?',
      message: ex.name + ' will be removed from ' + day.name + '. You can add it again from the exercise library.',
      confirmLabel: 'Remove exercise',
      danger: true,
      onConfirm: function () {
        if (index > 0 && day.exercises[index - 1].supersetNext) day.exercises[index - 1].supersetNext = false;
        day.exercises = day.exercises.filter(function (e) { return e.id !== exId; });
        S.save();
        refresh();
        UI.toast('Exercise removed.');
      }
    });
  }

  function toggleDeload() {
    var state = S.get();
    var active = !!state.activeSession;
    var enabled = S.setDeload(!S.isDeload());
    refresh();
    var message = enabled
      ? 'Deload week on · about 30% fewer sets and 10% lighter recommended loads.'
      : 'Deload week off · baseline working sets restored.';
    if (active) message += ' The current session keeps its logged prescriptions; new sessions use this setting.';
    UI.toast(message, enabled ? 'good' : '');
    return state;
  }

  function toggleProgramSuperset(dayId, exId) {
    var state = S.get();
    var program = state.program;
    if (!program) return;
    var day = program.days.filter(function (d) { return d.id === dayId; })[0];
    if (!day) return;
    var index = day.exercises.findIndex(function (e) { return e.id === exId; });
    if (index === -1 || index >= day.exercises.length - 1) return;
    var ex = day.exercises[index];
    ex.supersetNext = !ex.supersetNext;
    S.save();
    refresh();
    UI.toast(ex.supersetNext ? 'Superset linked.' : 'Superset unlinked.');
  }

  function toggleSessionSuperset(entryIndex) {
    var state = S.get();
    var active = state.activeSession;
    if (!active || !active.entries[entryIndex] || !active.entries[entryIndex + 1]) return;
    var entry = active.entries[entryIndex];
    entry.supersetNext = !entry.supersetNext;
    if (state.program) {
      var day = state.program.days.filter(function (d) { return d.id === active.dayId; })[0];
      if (day) {
        var programEx = day.exercises.filter(function (ex) { return ex.id === entry.programExerciseId; })[0];
        if (programEx) programEx.supersetNext = entry.supersetNext;
      }
    }
    S.save();
    refresh();
    UI.toast(entry.supersetNext ? 'Superset linked. Alternate one set each.' : 'Superset unlinked.');
  }

  function resetAll() {
    UI.confirm({
      title: 'Clear all FitCheck data?',
      message: 'This deletes your program, session history, personal records, profile, settings and any workout in progress from this browser, then returns to the landing page. Export a backup first if there is anything you want to keep.',
      confirmLabel: 'Delete everything',
      danger: true,
      onConfirm: function () {
        S.reset();
        S.applyTheme('obsidian');
        UI.closeModal();
        navigate('landing');
        UI.toast('All local FitCheck data cleared.');
      }
    });
  }

  function deleteProgram() {
    var state = S.get();
    if (!state.program) {
      navigate('landing');
      return;
    }
    UI.confirm({
      title: 'Delete active program?',
      message: 'Delete active program and return to the landing page? Your logged sessions, profile and settings stay saved.' + (state.activeSession ? ' The workout in progress will be discarded.' : ''),
      confirmLabel: 'Delete program',
      danger: true,
      onConfirm: function () {
        state.program = null;
        state.activeSession = null;
        state.onboarded = false;
        S.save();
        UI.closeModal();
        navigate('landing');
        UI.toast('Program deleted. Logged sessions and settings are still saved.');
      }
    });
  }

  function deleteLog(logId) {
    var state = S.get();
    var log = (state.workoutHistory || []).filter(function (l) { return l.id === logId; })[0];
    if (!log) { UI.toast('Session not found.', 'bad'); return; }
    UI.confirm({
      title: 'Delete this session?',
      message: 'The ' + UI.fmtDate(log.date) + ' ' + log.dayName + ' session will be removed from the logbook. PREVIOUS values and PRs recalculate from the remaining history.',
      confirmLabel: 'Delete session',
      danger: true,
      onConfirm: function () {
        state.workoutHistory = state.workoutHistory.filter(function (l) { return l.id !== logId; });
        S.save();
        refresh();
        UI.toast('Session deleted.');
      }
    });
  }

  function logBodyweight() {
    var weightEl = document.getElementById('bw-weight');
    var dateEl = document.getElementById('bw-date');
    if (!weightEl) return;
    var display = S.num(weightEl.value, 0);
    if (!isFinite(display) || display <= 0) {
      UI.toast('Enter a bodyweight first.', 'bad');
      weightEl.focus();
      return;
    }
    var kg = S.toKg(display, S.get().settings.units);
    if (kg < 25 || kg > 350) {
      UI.toast('Enter a bodyweight between 25 and 350 kg (55–770 lb).', 'bad');
      weightEl.focus();
      return;
    }
    var entry = S.logBodyweight(dateEl && dateEl.value ? dateEl.value : null, kg);
    if (!entry) { UI.toast('That check-in could not be saved.', 'bad'); return; }
    refresh();
    UI.toast('Bodyweight check-in saved.', 'good');
  }

  function deleteBodyweight(date) {
    UI.confirm({
      title: 'Delete this check-in?',
      message: 'The bodyweight entry for ' + UI.fmtDate(date) + ' will be removed from the logbook.',
      confirmLabel: 'Delete check-in',
      danger: true,
      onConfirm: function () {
        S.deleteBodyweight(date);
        refresh();
        UI.toast('Check-in removed.');
      }
    });
  }

  function loadSampleHistory() {
    function apply() {
      var result = S.loadSampleHistory();
      if (!result) { UI.toast('Could not load sample history.', 'bad'); return; }
      refresh();
      UI.toast('Sample history loaded · ' + result.sessions + ' sessions across 4 weeks and ' + result.checkins + ' bodyweight check-ins.', 'good');
    }
    var existing = (S.get().workoutHistory || []).length;
    if (existing) {
      UI.confirm({
        title: 'Replace history with sample data?',
        message: 'This replaces your ' + existing + ' logged session' + (existing === 1 ? '' : 's') + ' with 4 weeks of sample progressive-overload sessions. Your program, settings, exercise cues and active session stay untouched.',
        confirmLabel: 'Load sample history',
        danger: true,
        onConfirm: apply
      });
      return;
    }
    apply();
  }

  function filterLogbook() {
    var main = document.querySelector('.logbook-main');
    if (!main) return;
    var search = main.querySelector('[data-logbook-search]');
    var daySelect = main.querySelector('[data-logbook-day]');
    var query = search ? search.value.trim().toLowerCase() : '';
    var day = daySelect ? daySelect.value : '';
    var entries = main.querySelectorAll('.logbook-entry');
    var visible = 0;
    Array.prototype.forEach.call(entries, function (entry) {
      var haystack = entry.getAttribute('data-log-search') || '';
      var matchesText = !query || haystack.indexOf(query) !== -1;
      var matchesDay = !day || entry.getAttribute('data-log-day') === day;
      var show = matchesText && matchesDay;
      entry.hidden = !show;
      if (show) visible += 1;
    });
    var empty = main.querySelector('[data-logbook-empty]');
    if (empty) empty.hidden = entries.length === 0 || visible > 0;
    var count = main.querySelector('[data-logbook-count]');
    if (count && entries.length) {
      count.textContent = visible === entries.length
        ? entries.length + ' session' + (entries.length === 1 ? '' : 's') + ' · newest first'
        : visible + ' of ' + entries.length + ' sessions';
    }
  }

  function filterPRs(group, trigger) {
    var card = trigger.closest('[data-pr-card]');
    if (!card) return;
    var groups = {
      chest: ['chest'],
      back: ['back'],
      legs: ['quads', 'hamstrings', 'glutes', 'calves'],
      shoulders: ['shoulders'],
      arms: ['biceps', 'triceps']
    };
    var wanted = groups[group] || null;
    var pills = card.querySelectorAll('[data-action="pr-filter"]');
    Array.prototype.forEach.call(pills, function (pill) {
      var active = pill === trigger;
      pill.classList.toggle('is-active', active);
      pill.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    var rows = card.querySelectorAll('tr[data-pr-muscles]');
    var visible = 0;
    Array.prototype.forEach.call(rows, function (row) {
      var muscles = (row.getAttribute('data-pr-muscles') || '').split(/\s+/);
      var show = !wanted || wanted.some(function (m) { return muscles.indexOf(m) !== -1; });
      row.hidden = !show;
      if (show) visible += 1;
    });
    var empty = card.querySelector('[data-pr-empty]');
    if (empty) empty.hidden = rows.length === 0 || visible > 0;
    var count = card.querySelector('[data-pr-count]');
    if (count && rows.length) {
      count.textContent = group === 'all'
        ? rows.length + (rows.length === 1 ? ' lift' : ' lifts')
        : visible + ' of ' + rows.length + ' lifts';
    }
  }

  function handleAction(el, event) {
    var action = el.getAttribute('data-action');
    if (!action) return false;
    var state = S.get();
    var tag = el.tagName.toLowerCase();
    if (tag === 'a' || el.closest('a')) event.preventDefault();

    switch (action) {
      case 'go-home':
        navigate(state.program ? 'dashboard' : 'landing');
        return true;
      case 'navigate':
        navigate(el.getAttribute('data-view'));
        return true;
      case 'new-program':
        UI.openWizard();
        return true;
      case 'open-settings':
        UI.openSettings();
        return true;
      case 'close-modal':
        UI.closeModal();
        return true;
      case 'set-units':
        setUnits(el.getAttribute('data-units'));
        return true;
      case 'bio-unit': {
        var bioUnitSource = el.closest('[data-bio-source]');
        var bioUnitName = bioUnitSource ? bioUnitSource.getAttribute('data-bio-source') : '';
        var kind = el.getAttribute('data-bio-kind');
        var unit = el.getAttribute('data-bio-unit');
        if (bioUnitName === 'wizard' && UI.wizardBioUnit) UI.wizardBioUnit(kind, unit);
        else if (bioUnitName === 'settings' && UI.settingsBioUnit) UI.settingsBioUnit(kind, unit);
        return true;
      }
      case 'bio-sex': {
        var bioSexSource = el.closest('[data-bio-source]');
        var bioSexName = bioSexSource ? bioSexSource.getAttribute('data-bio-source') : '';
        var sex = el.getAttribute('data-bio-sex');
        if (bioSexName === 'wizard' && UI.wizardBioSex) UI.wizardBioSex(sex);
        else if (bioSexName === 'settings' && UI.settingsBioSex) UI.settingsBioSex(sex);
        return true;
      }
      case 'set-theme':
        UI.setThemeUI(el.getAttribute('data-theme'));
        UI.syncChrome(currentView);
        return true;
      case 'scroll-how': {
        var target = document.getElementById('how-it-works');
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return true;
      }

      /* Wizard */
      case 'wiz-set': UI.wizardSet(el.getAttribute('data-key'), el.getAttribute('data-value')); return true;
      case 'wiz-theme': UI.wizardTheme(el.getAttribute('data-theme')); return true;
      case 'wiz-next': UI.wizardNext(); return true;
      case 'wiz-back': UI.wizardPrev(); return true;
      case 'wiz-generate': UI.wizardGenerate(); return true;
      case 'wiz-cancel': UI.closeModal(); return true;

      /* Program editing */
      case 'edit-exercise': UI.openExerciseEdit(el.getAttribute('data-day'), el.getAttribute('data-ex')); return true;
      case 'swap-exercise': UI.openSwapExercise(el.getAttribute('data-day'), el.getAttribute('data-ex')); return true;
      case 'add-exercise': UI.openAddExercise(el.getAttribute('data-day')); return true;
      case 'rename-day': UI.renameDay(el.getAttribute('data-day')); return true;
      case 'remove-exercise': removeExercise(el.getAttribute('data-day'), el.getAttribute('data-ex')); return true;
      case 'toggle-superset': toggleProgramSuperset(el.getAttribute('data-day'), el.getAttribute('data-ex')); return true;
      case 'toggle-superset-session': toggleSessionSuperset(parseInt(el.getAttribute('data-entry'), 10)); return true;
      case 'toggle-deload': toggleDeload(); return true;
      case 'perform-swap':
        UI.swapProgramExercise(el.getAttribute('data-day'), el.getAttribute('data-ex'), el.getAttribute('data-exercise'));
        return true;
      case 'perform-add':
        UI.addProgramExercise(el.getAttribute('data-day'), el.getAttribute('data-exercise'));
        return true;
      case 'toggle-volume': {
        var sub = el.parentNode ? el.parentNode.querySelector('.volume-sub') : null;
        if (sub) {
          var isOpen = el.getAttribute('aria-expanded') === 'true';
          var muscleName = el.querySelector('.vol-name, .week-vol-name');
          el.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
          if (muscleName) {
            el.setAttribute('aria-label', (isOpen ? 'Expand ' : 'Collapse ') + muscleName.textContent.trim() + ' sub-muscle breakdown');
          }
          el.classList.toggle('is-open', !isOpen);
          sub.hidden = isOpen;
        }
        return true;
      }

      /* Session */
      case 'start-session': FC.session.start(el.getAttribute('data-day')); return true;
      case 'resume-session': navigate('session'); return true;
      case 'finish-session': FC.session.finish(); return true;
      case 'discard-session': FC.session.discard(); return true;
      case 'toggle-set': FC.session.toggleSet(parseInt(el.getAttribute('data-entry'), 10), parseInt(el.getAttribute('data-set'), 10)); return true;
      case 'toggle-warmup': FC.session.toggleWarmup(parseInt(el.getAttribute('data-entry'), 10), parseInt(el.getAttribute('data-set'), 10)); return true;
      case 'toggle-plates': FC.session.togglePlates(el); return true;
      case 'copy-prev-set':
      case 'copy-set-above':
        FC.session.copyPreviousSet(parseInt(el.getAttribute('data-entry'), 10), parseInt(el.getAttribute('data-set'), 10));
        return true;
      case 'add-set': FC.session.addSet(parseInt(el.getAttribute('data-entry'), 10)); return true;
      case 'alternate-superset': FC.session.alternateSuperset(parseInt(el.getAttribute('data-entry'), 10)); return true;

      /* Progress & data */
      case 'view-log': UI.openLogDetails(el.getAttribute('data-log')); return true;
      case 'delete-log': deleteLog(el.getAttribute('data-log')); return true;
      case 'pr-filter': filterPRs(el.getAttribute('data-group'), el); return true;
      case 'log-bodyweight': logBodyweight(); return true;
      case 'delete-bodyweight': deleteBodyweight(el.getAttribute('data-date')); return true;
      case 'load-sample-history':
      case 'load-demo-history':
        loadSampleHistory(); return true;
      case 'export-data': exportData(); return true;
      case 'import-data': {
        var fileInput = document.getElementById('import-file');
        if (fileInput) fileInput.click();
        return true;
      }
      case 'delete-program': deleteProgram(); return true;
      case 'reset-data': resetAll(); return true;
      default:
        return false;
    }
  }

  /* ------------------------------------------------------------------------
     Delegated events
     ------------------------------------------------------------------------ */
  function onDocumentClick(event) {
    var el = event.target.closest('[data-action]');
    if (!el) return;
    if (handleAction(el, event)) event.preventDefault();
  }

  function sanitizeNumericInput(target) {
    if (!target || !target.matches || !target.matches('input[type="number"]')) return;
    if (target.validity && target.validity.badInput) {
      target.value = '';
      return;
    }
    if (target.value === '') return;
    if (target.value.trim().charAt(0) === '-') { target.value = ''; return; }
    var parsed = S.num(target.value, null);
    if (parsed == null || parsed < 0) target.value = '';
  }

  function onDocumentInput(event) {
    var target = event.target;
    sanitizeNumericInput(target);
    if (target.matches('[data-session-field]')) {
      FC.session.setField(
        parseInt(target.getAttribute('data-entry'), 10),
        parseInt(target.getAttribute('data-set'), 10),
        target.getAttribute('data-session-field'),
        target.value
      );
      return;
    }
    if (target.matches('[data-exercise-note]')) {
      FC.session.setNote(parseInt(target.getAttribute('data-entry'), 10), target.value);
      return;
    }
    if (target.matches('[data-logbook-search]')) {
      filterLogbook();
      return;
    }
    if (target.matches('[data-wizard-input]')) {
      UI.wizardText(target.getAttribute('data-wizard-input'), target.value);
      return;
    }
    if (target.matches('[data-bio-field]')) {
      var bioSource = target.closest('[data-bio-source]');
      var bioName = bioSource ? bioSource.getAttribute('data-bio-source') : '';
      var bioField = target.getAttribute('data-bio-field');
      if (bioName === 'wizard' && UI.wizardBioField) UI.wizardBioField(bioField, target.value);
      else if (bioName === 'settings' && UI.settingsBioField) UI.settingsBioField(bioField, target.value);
    }
  }

  function onDocumentChange(event) {
    var target = event.target;
    sanitizeNumericInput(target);
    if (target.matches('[data-session-field]')) {
      FC.session.setField(
        parseInt(target.getAttribute('data-entry'), 10),
        parseInt(target.getAttribute('data-set'), 10),
        target.getAttribute('data-session-field'),
        target.value
      );
      return;
    }
    if (target.matches('[data-chart-exercise]')) {
      S.setChartExercise(target.value);
      refresh();
      return;
    }
    if (target.matches('[data-logbook-day]')) {
      filterLogbook();
    }
  }

  function onDocumentKeydown(event) {
    var target = event.target;
    if (!event.ctrlKey && !event.metaKey && !event.altKey && target && target.matches && target.matches('input[type="number"]') &&
      (event.key === '-' || event.key === '+' || event.key === 'e' || event.key === 'E')) {
      event.preventDefault();
      return;
    }
    if (event.key === 'Enter' && event.target.id === 'bw-weight') {
      event.preventDefault();
      logBodyweight();
      return;
    }
    if (event.key === 'Enter' && event.target.matches('input[data-exercise-note]')) {
      event.preventDefault();
      event.target.blur();
      return;
    }
    if (event.key === 'Enter' && event.target.matches('[data-session-field]')) {
      event.preventDefault();
      var fields = Array.prototype.slice.call(document.querySelectorAll('[data-session-field]'));
      var index = fields.indexOf(event.target);
      if (index > -1 && index < fields.length - 1) {
        var next = fields[index + 1];
        try { next.focus({ preventScroll: false }); } catch (err) { next.focus(); }
      } else if (event.target.blur) {
        event.target.blur();
      }
    }
  }

  function onHashChange() {
    if (suppressHash) return;
    var view = (location.hash || '').replace('#', '');
    if (!view) view = S.get().program ? 'dashboard' : 'landing';
    var target = validView(view);
    if (target !== view || target !== currentView) navigate(view);
  }

  function init() {
    viewEl = document.getElementById('view');
    var state = S.load();
    S.applyTheme(state.settings.theme);
    UI.syncChrome('landing');

    var fileInput = document.getElementById('import-file');
    if (fileInput) {
      fileInput.addEventListener('change', function () {
        var file = this.files && this.files[0];
        this.value = '';
        readImport(file);
      });
    }

    document.addEventListener('click', onDocumentClick);
    document.addEventListener('input', onDocumentInput);
    document.addEventListener('change', onDocumentChange);
    document.addEventListener('keydown', onDocumentKeydown);
    window.addEventListener('hashchange', onHashChange);

    var initial = (location.hash || '').replace('#', '');
    if (!initial || initial === 'home') initial = state.program ? 'dashboard' : 'landing';
    navigate(initial);

    // Surface an unfinished session without interrupting the current view.
    if (state.activeSession && initial !== 'session') {
      UI.toast('An unfinished session is waiting. Resume it when you are ready.');
    }
  }

  FC.app = {
    navigate: navigate,
    refresh: refresh,
    currentView: function () { return currentView; },
    exportData: exportData,
    importData: readImport
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
