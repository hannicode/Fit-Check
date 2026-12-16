/* FitCheck — workout session, carryover logbook and PR detection. */
(function () {
  'use strict';

  var FC = window.FC = window.FC || {};
  var D = FC.data;
  var S = FC.store;
  var UI = FC.ui;

  var esc = UI.esc;
  var icon = UI.icon;

  var elapsedInterval = null;

  /* ------------------------------------------------------------------------
     Session construction
     ------------------------------------------------------------------------ */
  function buildSession(day) {
    var deload = S.isDeload();
    var entries = day.exercises.map(function (ex) {
      var last = S.lastEntryForExercise(ex.exerciseId);
      var lastWorking = last ? S.workingSets(last.sets).filter(function (s) { return s.reps > 0; }) : [];
      var targetSets = deload ? S.deloadSets(ex.sets) : ex.sets;
      var sets = [];
      for (var i = 0; i < targetSets; i += 1) {
        var prev = lastWorking.length ? (lastWorking[i] || lastWorking[lastWorking.length - 1]) : null;
        var weightKg = prev ? prev.weightKg : 0;
        if (deload && weightKg > 0) weightKg = S.deloadWeightKg(weightKg);
        sets.push({
          weightKg: weightKg,
          reps: 0,
          rir: ex.rir,
          done: false,
          warmup: false,
          prefilled: !!prev && (prev.weightKg || 0) > 0
        });
      }
      return {
        programExerciseId: ex.id,
        exerciseId: ex.exerciseId,
        name: ex.name,
        muscle: ex.muscle,
        secondary: (ex.secondary || []).slice(),
        primaryTarget: ex.primaryTarget,
        secondaryMuscles: (ex.secondaryMuscles || []).slice(),
        targetSets: targetSets,
        baseTargetSets: ex.sets,
        deload: deload,
        supersetNext: !!ex.supersetNext,
        repMin: ex.repMin,
        repMax: ex.repMax,
        rir: ex.rir,
        rest: ex.rest,
        sets: sets
      };
    });
    return {
      dayId: day.id,
      dayName: day.name,
      startedAt: new Date().toISOString(),
      entries: entries
    };
  }

  function findDay(dayId) {
    var program = S.get().program;
    if (!program) return null;
    return program.days.filter(function (d) { return d.id === dayId; })[0] || null;
  }

  function beginSession(dayId) {
    var day = findDay(dayId);
    if (!day || !day.exercises.length) { UI.toast('That training day has no exercises.', 'bad'); return; }
    var state = S.get();
    state.activeSession = buildSession(day);
    S.save();
    if (FC.app) FC.app.navigate('session');
    UI.toast('Session started · ' + day.name, 'good');
  }

  function start(dayId) {
    var state = S.get();
    if (state.activeSession) {
      if (state.activeSession.dayId === dayId) {
        if (FC.app) FC.app.navigate('session');
        UI.toast('Resuming your active session.');
        return;
      }
      UI.confirm({
        title: 'Replace active session?',
        message: 'You already have a session in progress for ' + state.activeSession.dayName + '. Starting ' + (findDay(dayId) ? findDay(dayId).name : 'another day') + ' will discard it.',
        confirmLabel: 'Start new session',
        danger: true,
        onConfirm: function () { beginSession(dayId); }
      });
      return;
    }
    beginSession(dayId);
  }

  function discard() {
    var active = S.get().activeSession;
    if (!active) return;
    UI.confirm({
      title: 'Discard this session?',
      message: 'All sets logged in ' + active.dayName + ' will be removed. This cannot be undone.',
      confirmLabel: 'Discard session',
      danger: true,
      onConfirm: function () {
        S.get().activeSession = null;
        S.clearDraft();
        S.save();
        if (FC.app) FC.app.navigate('dashboard');
        UI.toast('Session discarded.');
      }
    });
  }

  /* ------------------------------------------------------------------------
     Session rendering
     ------------------------------------------------------------------------ */
  function displayWeightValue(kg) {
    var v = S.toDisplayWeight(kg);
    return v > 0 ? String(v) : '';
  }

  function sessionStats(active) {
    var total = 0;
    var done = 0;
    var doneEntries = 0;
    var volume = 0;
    (active.entries || []).forEach(function (entry) {
      var sets = entry.sets || [];
      sets.forEach(function (set) {
        if (set.warmup) return;
        total += 1;
        if (set.done) {
          done += 1;
          volume += S.setVolume(set.weightKg, set.reps);
        }
      });
      if (sets.some(function (set) { return set.done && !set.warmup; })) doneEntries += 1;
    });
    return {
      total: total,
      done: done,
      doneEntries: doneEntries,
      volume: volume,
      percent: total ? Math.round(done / total * 100) : 0
    };
  }

  function previousMarkup(prev, units) {
    if (!prev) return '<span class="set-prev">—</span>';
    var weight = prev.weightKg > 0 ? S.formatWeight(prev.weightKg, units, false) : 'BW';
    var unit = prev.weightKg > 0 ? ' <span class="set-prev-unit">' + (units === 'lb' ? 'lb' : 'kg') + '</span>' : '';
    var full = S.formatWeight(prev.weightKg, units, true) + ' × ' + prev.reps + ' @ ' + prev.rir + ' RIR';
    return '<span class="set-prev" title="' + esc(full) + '">' + esc(weight) + unit + ' × ' + prev.reps +
      '<span class="set-prev-rir"> @ ' + prev.rir + ' RIR</span></span>';
  }

  function bestHistory() {
    var map = {};
    S.get().workoutHistory.forEach(function (log) {
      (log.entries || []).forEach(function (entry) {
        var working = S.workingSets(entry.sets);
        if (!working.length) return;
        var current = map[entry.exerciseId] || { e1rm: 0, weight: 0, reps: 0 };
        var e1rm = S.bestE1rm(working);
        var weight = S.maxWeight(working);
        var reps = working.reduce(function (max, s) { return Math.max(max, s.reps); }, 0);
        map[entry.exerciseId] = {
          e1rm: Math.max(current.e1rm, e1rm),
          weight: Math.max(current.weight, weight),
          reps: Math.max(current.reps, reps)
        };
      });
    });
    return map;
  }

  function setBeatsRecord(set, prior) {
    if (!prior || !set.done || set.warmup || set.reps <= 0) return false;
    var e1rm = S.estimated1RM(set.weightKg, set.reps);
    if (set.weightKg > prior.weight + 0.001) return true;
    if (e1rm > prior.e1rm + 0.05) return true;
    if (set.weightKg <= 0 && prior.reps > 0 && set.reps > prior.reps) return true;
    return false;
  }

  function statusForEntry(entry) {
    var last = S.lastEntryForExercise(entry.exerciseId);
    var lastWorking = last ? S.workingSets(last.sets) : [];
    var lastTop = !!(last && lastWorking.length >= entry.targetSets && S.hitTopRange(lastWorking, entry.repMax, entry.rir));
    var lastBest = lastWorking.length ? S.maxWeight(lastWorking) : 0;
    var suggested = lastTop && lastBest > 0 ? S.round(lastBest + S.incrementKg(entry.exerciseId), 2) : null;
    var suggestion = null;

    if (!last) {
      suggestion = {
        kind: 'note',
        text: 'First time logging this movement. Choose a load that leaves about ' + entry.rir + ' reps in reserve.'
      };
    }

    return { last: last, lastWorking: lastWorking, lastTop: lastTop, suggested: suggested, suggestion: suggestion };
  }

  function render() {
    closePlates();
    var state = S.get();
    var active = state.activeSession;
    if (!active) return '';
    var units = state.settings.units;
    var deloadActive = state.settings.deload || active.entries.some(function (entry) { return !!entry.deload; });
    var stats = sessionStats(active);
    var totalSets = stats.total;
    var doneSets = stats.done;
    var doneEntries = stats.doneEntries;
    var volume = stats.volume;
    var percent = stats.percent;
    var started = new Date(active.startedAt);
    var elapsed = Math.max(0, (Date.now() - started.getTime()) / 1000);
    var bestMap = bestHistory();
    var livePrCount = 0;

    var blocks = active.entries.map(function (entry, entryIndex) {
      var status = statusForEntry(entry);
      var last = status.last;
      var lastWorking = status.lastWorking;
      var prior = bestMap[entry.exerciseId] || null;
      var note = S.exerciseNote(entry.exerciseId);
      var workingOrdinal = 0;
      var entryDeload = deloadActive || !!entry.deload;
      var baseWeight = lastWorking.length ? S.maxWeight(lastWorking) : 0;
      var deloadSuggested = baseWeight > 0 ? S.deloadWeightKg(baseWeight) : 0;
      var deloadText = entry.deload && baseWeight
        ? 'Loads prefilled around 90% of last session. Keep about ' + entry.rir + ' reps in reserve.'
        : deloadSuggested
          ? 'Suggested load ≈ ' + S.formatWeight(deloadSuggested) + ' (−10%). Keep about ' + entry.rir + ' reps in reserve.'
          : 'Use about 90% of your usual load and keep about ' + entry.rir + ' reps in reserve.';
      var deloadCue = entryDeload
        ? '<div class="suggest deload">' + icon('trend', 'icon-sm') + '<span><strong>Deload week</strong> · ' + esc(deloadText) + '</span></div>'
        : '';

      var rows = entry.sets.map(function (set, setIndex) {
        var prev;
        if (set.warmup) {
          prev = last && last.sets[setIndex] ? last.sets[setIndex] : (lastWorking.length ? lastWorking[0] : null);
        } else {
          prev = lastWorking.length ? (lastWorking[workingOrdinal] || lastWorking[lastWorking.length - 1]) : null;
          workingOrdinal += 1;
        }
        var isPr = setBeatsRecord(set, prior);
        if (isPr) livePrCount += 1;
        var top = set.done && !set.warmup && set.reps >= entry.repMax;
        var label = set.warmup ? 'W' : String(workingOrdinal).padStart(2, '0');
        var toggleLabel = set.warmup
          ? 'Warm-up set. Click to make it a working set.'
          : 'Working set ' + workingOrdinal + '. Click to make it a warm-up set.';
        var copyLabel = 'Copy set above';
        return '<tr class="set-row' + (set.done ? ' is-done' : '') + (top ? ' is-top' : '') + (isPr ? ' is-pr' : '') + (set.warmup ? ' is-warmup' : '') + '">' +
          '<td><div class="set-index-cell">' +
            '<button class="set-num-btn' + (set.warmup ? ' is-warmup' : '') + '" type="button" data-action="toggle-warmup" data-entry="' + entryIndex + '" data-set="' + setIndex + '" aria-pressed="' + (set.warmup ? 'true' : 'false') + '" aria-label="' + esc(toggleLabel) + '" title="' + esc(toggleLabel) + '">' + label + '</button>' +
            (setIndex > 0 ? '<button class="set-copy-btn" type="button" data-action="copy-prev-set" data-entry="' + entryIndex + '" data-set="' + setIndex + '" aria-label="' + copyLabel + '" title="' + copyLabel + ' — duplicate weight, reps and RIR from the previous set">' + icon('down', 'icon-sm') + '</button>' : '') +
          '</div>' +
            (isPr ? '<span class="pr-badge">🏆 PR</span>' : '') + '</td>' +
          '<td>' + previousMarkup(prev, units) + '</td>' +
          '<td><div class="weight-cell">' +
            '<input class="set-input' + (set.prefilled ? ' is-prefilled' : '') + '" type="number" inputmode="decimal" min="0" step="0.5" placeholder="BW" value="' + esc(displayWeightValue(set.weightKg)) + '" data-session-field="weight" data-entry="' + entryIndex + '" data-set="' + setIndex + '" aria-label="' + esc(entry.name + ' set ' + (setIndex + 1) + ' weight in ' + (units === 'lb' ? 'pounds' : 'kilograms')) + '">' +
            (S.isBarbellExercise(entry.exerciseId) ? '<button class="plate-btn" type="button" data-action="toggle-plates" data-entry="' + entryIndex + '" data-set="' + setIndex + '" aria-haspopup="dialog" aria-expanded="false" aria-label="Show plates per side for ' + esc(entry.name) + ' set ' + (setIndex + 1) + '" title="Plates per side">' + icon('plates', 'icon-sm') + '</button>' : '') +
          '</div></td>' +
          '<td><input class="set-input" type="number" inputmode="decimal" min="0" max="100" step="1" placeholder="' + entry.repMin + '–' + entry.repMax + '" value="' + (set.reps > 0 ? set.reps : '') + '" data-session-field="reps" data-entry="' + entryIndex + '" data-set="' + setIndex + '" aria-label="' + esc(entry.name + ' set ' + (setIndex + 1) + ' reps') + '"></td>' +
          '<td><select class="set-rir" data-session-field="rir" data-entry="' + entryIndex + '" data-set="' + setIndex + '" aria-label="' + esc(entry.name + ' set ' + (setIndex + 1) + ' RIR') + '">' +
            [0, 1, 2, 3, 4, 5].map(function (r) { return '<option value="' + r + '"' + (set.rir === r ? ' selected' : '') + '>' + r + '</option>'; }).join('') +
          '</select></td>' +
          '<td><button class="set-done" type="button" data-action="toggle-set" data-entry="' + entryIndex + '" data-set="' + setIndex + '" aria-pressed="' + (set.done ? 'true' : 'false') + '" aria-label="' + (set.done ? 'Mark set incomplete' : 'Mark set complete') + '">' + icon('check', 'icon-sm') + '</button></td>' +
        '</tr>';
      }).join('');

      return '<article class="ex-block" id="session-entry-' + entryIndex + '">' +
        '<div class="ex-block-head">' +
          '<div class="ex-block-title">' +
            '<h3>' + esc(entry.name) + '</h3>' +
            '<div class="ex-block-presc"><span>' + entry.targetSets + ' × ' + entry.repMin + '–' + entry.repMax + '</span><span>RIR ' + entry.rir + '</span><span>rest ' + UI.fmtRest(entry.rest) + '</span><span class="tag" style="padding:0 5px;font-size:.5625rem">' + esc(D.muscleName(entry.muscle)) + '</span>' + (entryDeload ? '<span class="tag tag-accent" style="padding:0 5px;font-size:.5625rem">Deload</span>' : '') + '</div>' +
            (status.lastTop && !entryDeload ? '<div class="progression-cue" title="' + esc(status.suggested ? 'Next load around ' + S.formatWeight(status.suggested) : 'Progress the load next session') + '">' + icon('trend', 'icon-sm') + ' ↑ Increase weight next</div>' : '') +
          '</div>' +
        '</div>' +
        '<div class="ex-note-row">' +
          '<span class="ex-note-label">Cue</span>' +
          '<input class="ex-note-input" type="text" maxlength="160" value="' + esc(note) + '" placeholder="Seat pin #4, control eccentric…" data-exercise-note data-entry="' + entryIndex + '" aria-label="Persistent setup note for ' + esc(entry.name) + '">' +
        '</div>' +
        deloadCue +
        (status.suggestion ? '<div class="suggest note">' + icon('dots') + '<span>' + esc(status.suggestion.text) + '</span></div>' : '') +
        '<table class="set-table">' +
          '<thead><tr><th>Set</th><th>Previous</th><th>' + (units === 'lb' ? 'Lbs' : 'Kg') + '</th><th>Reps</th><th>RIR</th><th>Done</th></tr></thead>' +
          '<tbody>' + rows + '</tbody>' +
        '</table>' +
        '<div class="set-foot">' +
          '<button class="btn btn-ghost btn-sm add-set" type="button" data-action="add-set" data-entry="' + entryIndex + '">' + icon('plus', 'icon-sm') + ' Add set</button>' +
          '<span class="prev-note">' + (lastWorking.length ? 'Last: ' + esc(UI.fmtDateShort(last.date)) + ' · ' + esc(topSetSummary(lastWorking, units)) : (last ? 'No previous working sets' : 'No previous session')) + '</span>' +
        '</div>' +
      '</article>';
    });

    var sessionLinkMarkup = active.entries.map(function (entry, entryIndex) {
      var following = active.entries[entryIndex + 1];
      if (!following) return '';
      var linked = !!entry.supersetNext;
      var verb = linked ? 'Unlink ' : 'Link ';
      return '<div class="superset-linkbar session-superset-link' + (linked ? ' is-linked' : '') + '">' +
        '<button class="superset-btn" type="button" data-action="toggle-superset-session" data-entry="' + entryIndex + '" aria-pressed="' + (linked ? 'true' : 'false') + '" aria-label="' + verb + esc(entry.name) + ' and ' + esc(following.name) + ' as a superset" title="' + verb + 'superset">' +
          icon('link', 'icon-sm') + '<span class="superset-btn-label">' + (linked ? 'Linked' : 'Superset') + '</span>' +
        '</button>' +
      '</div>';
    });

    var sessionGroups = S.supersetRanges(active.entries);
    var groupedBlocks = sessionGroups.map(function (group, groupIndex) {
      var inner = '';
      for (var i = group.start; i <= group.end; i += 1) {
        inner += blocks[i];
        if (i < group.end) inner += sessionLinkMarkup[i];
      }
      if (group.end > group.start) {
        inner = '<div class="superset-group session-superset">' +
          '<div class="superset-hint"><span>' + icon('link', 'icon-sm') + ' Alternate one set each, back-to-back.</span>' +
            '<button class="btn btn-ghost btn-sm superset-alternate" type="button" data-action="alternate-superset" data-entry="' + group.start + '">' + icon('swap', 'icon-sm') + ' Next set</button>' +
          '</div>' +
          inner +
        '</div>';
      }
      if (groupIndex < sessionGroups.length - 1) inner += sessionLinkMarkup[group.end];
      return inner;
    }).join('');

    var navLinks = active.entries.map(function (entry, index) {
      var working = entry.sets.filter(function (s) { return !s.warmup; });
      var done = working.filter(function (s) { return s.done; }).length;
      var complete = working.length > 0 && done === working.length;
      return '<a class="session-ex-link' + (complete ? ' is-complete' : '') + '" href="#session-entry-' + index + '"><span>' + esc(entry.name) + '</span><span class="mono">' + done + '/' + working.length + '</span></a>';
    }).join('');

    return '<div class="shell session-page" style="padding-inline:0">' +
      '<div class="session-head">' +
        '<div>' +
          '<span class="eyebrow">Live session · ' + esc(UI.fmtDate(active.startedAt)) + '</span>' +
          '<h1 class="session-title">' + esc(active.dayName) + '</h1>' +
          '<div class="session-sub">' +
            '<span class="pill">' + icon('timer', 'icon-sm') + ' <span data-session-elapsed>' + UI.fmtClock(elapsed) + '</span></span>' +
            '<span class="pill">' + doneSets + ' / ' + totalSets + ' working sets</span>' +
            '<span class="pill">' + (doneEntries) + ' / ' + active.entries.length + ' movements started</span>' +
            (livePrCount ? '<span class="pill pr-pill">🏆 ' + livePrCount + ' PR' + (livePrCount > 1 ? 's' : '') + '</span>' : '') +
            (deloadActive ? '<span class="pill deload-session-pill">' + icon('trend', 'icon-sm') + ' Deload week</span>' : '') +
          '</div>' +
        '</div>' +
        '<div class="session-actions">' +
          '<button class="btn btn-primary" type="button" data-action="finish-session">' + icon('check', 'icon-sm') + ' Complete &amp; Save Session</button>' +
          '<button class="btn btn-ghost" type="button" data-action="discard-session">Discard</button>' +
        '</div>' +
      '</div>' +

      '<div class="session-grid">' +
        '<div class="session-list">' +
          groupedBlocks +
          '<div class="session-complete-bar">' +
            '<div class="complete-copy">' +
              '<div class="card-kicker">Session control</div>' +
              '<div class="complete-title">' + doneSets + ' / ' + totalSets + ' working sets · ' + esc(S.formatVolume(volume)) + ' logged</div>' +
              '<p class="help">Save to update PREVIOUS values, add PRs to the logbook and carry your weights into the next session.</p>' +
            '</div>' +
            '<div class="complete-actions">' +
              '<button class="btn btn-primary" type="button" data-action="finish-session">' + icon('check', 'icon-sm') + ' Complete &amp; Save Session</button>' +
              '<button class="btn btn-ghost" type="button" data-action="discard-session">Discard</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<aside class="session-panel">' +
          '<section class="card card-pad">' +
            '<div class="card-kicker">Session progress</div>' +
            '<div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:10px">' +
              '<span class="card-title" data-live-sets>' + doneSets + ' / ' + totalSets + '</span>' +
              '<span class="mono" style="font-size:.6875rem;color:var(--muted)"><span data-live-percent-label>' + percent + '</span>%</span>' +
            '</div>' +
            '<div class="progress-bar"><span data-live-percent style="width:' + percent + '%"></span></div>' +
            '<div class="session-kpis" style="margin-top:14px">' +
              '<div class="session-kpi"><div class="stat-label">Volume</div><div class="num" data-live-volume>' + esc(S.formatVolume(volume)) + '</div></div>' +
              '<div class="session-kpi"><div class="stat-label">Elapsed</div><div class="num" data-session-elapsed>' + esc(UI.fmtClock(elapsed)) + '</div></div>' +
            '</div>' +
          '</section>' +
          '<section class="card card-pad session-ex-nav-card">' +
            '<div class="card-kicker">Exercise order</div>' +
            '<div class="session-ex-nav">' + navLinks + '</div>' +
          '</section>' +
        '</aside>' +
      '</div>' +
    '</div>';
  }

  function topSetSummary(sets, units) {
    var best = S.topSet(sets);
    if (!best) return '—';
    return (best.weightKg > 0 ? S.formatWeight(best.weightKg, units, false) + ' × ' : 'BW × ') + best.reps;
  }

  /* ------------------------------------------------------------------------
     Inputs
     ------------------------------------------------------------------------ */
  function parseEntry(index) {
    var active = S.get().activeSession;
    if (!active) return null;
    var entry = active.entries[index];
    return entry || null;
  }

  function setField(entryIndex, setIndex, field, value) {
    var entry = parseEntry(entryIndex);
    if (!entry || !entry.sets[setIndex]) return;
    var set = entry.sets[setIndex];
    if (field === 'weight') {
      set.weightKg = Math.max(0, S.num(S.toKg(value, S.get().settings.units), 0));
      set.prefilled = false;
      var input = document.querySelector('[data-session-field="weight"][data-entry="' + entryIndex + '"][data-set="' + setIndex + '"]');
      if (input) input.classList.remove('is-prefilled');
    } else if (field === 'reps') {
      set.reps = S.clamp(Math.round(S.num(value, 0)), 0, 100);
    } else if (field === 'rir') {
      set.rir = S.clamp(Math.round(S.num(value, entry.rir == null ? 2 : entry.rir)), 0, 5);
    }
    S.save();
    updateLiveMetrics();
    if (platesPop && platesPop.__entry === entryIndex && platesPop.__set === setIndex) {
      renderPlates(entry, set);
    }
  }

  function updateLiveMetrics() {
    var active = S.get().activeSession;
    if (!active) return;
    var stats = sessionStats(active);
    document.querySelectorAll('[data-live-sets]').forEach(function (el) { el.textContent = stats.done + ' / ' + stats.total; });
    document.querySelectorAll('[data-live-volume]').forEach(function (el) { el.textContent = S.formatVolume(stats.volume); });
    document.querySelectorAll('[data-live-percent]').forEach(function (el) { el.style.width = stats.percent + '%'; });
    document.querySelectorAll('[data-live-percent-label]').forEach(function (el) { el.textContent = stats.percent; });
  }

  function toggleSet(entryIndex, setIndex) {
    var entry = parseEntry(entryIndex);
    if (!entry || !entry.sets[setIndex]) return;
    var set = entry.sets[setIndex];
    if (!set.done && set.reps <= 0) {
      UI.toast('Enter at least one rep before completing the set.', 'bad');
      var repsInput = document.querySelector('[data-session-field="reps"][data-entry="' + entryIndex + '"][data-set="' + setIndex + '"]');
      if (repsInput) repsInput.focus();
      return;
    }
    set.done = !set.done;
    if (set.done) set.prefilled = false;
    S.save();
    if (FC.app) FC.app.refresh();
    if (set.done) {
      var btn = document.querySelector('[data-action="toggle-set"][data-entry="' + entryIndex + '"][data-set="' + setIndex + '"]');
      if (btn) btn.focus({ preventScroll: true });
    }
  }

  function addSet(entryIndex) {
    var entry = parseEntry(entryIndex);
    if (!entry) return;
    if (entry.sets.length >= 12) { UI.toast('Twelve sets is the maximum for one session.', 'bad'); return; }
    var target = entry.sets[entry.sets.length - 1];
    entry.sets.push({
      weightKg: target ? target.weightKg : 0,
      reps: 0,
      rir: entry.rir,
      done: false,
      warmup: false,
      prefilled: !!(target && target.weightKg > 0)
    });
    S.save();
    if (FC.app) FC.app.refresh();
    var input = document.querySelector('[data-session-field="reps"][data-entry="' + entryIndex + '"][data-set="' + (entry.sets.length - 1) + '"]');
    if (input) input.focus();
  }

  function setNote(entryIndex, value) {
    var entry = parseEntry(entryIndex);
    if (!entry) return;
    S.setExerciseNote(entry.exerciseId, value);
  }

  function copyPreviousSet(entryIndex, setIndex) {
    var entry = parseEntry(entryIndex);
    if (!entry || setIndex < 1) return;
    var above = entry.sets[setIndex - 1];
    var target = entry.sets[setIndex];
    if (!above || !target) return;
    target.weightKg = above.weightKg || 0;
    target.reps = above.reps || 0;
    target.rir = above.rir == null ? entry.rir : above.rir;
    target.prefilled = false;
    S.save();
    if (FC.app) FC.app.refresh();
  }

  function toggleWarmup(entryIndex, setIndex) {
    var entry = parseEntry(entryIndex);
    if (!entry || !entry.sets[setIndex]) return;
    var set = entry.sets[setIndex];
    set.warmup = !set.warmup;
    S.save();
    if (FC.app) FC.app.refresh();
    var btn = document.querySelector('[data-action="toggle-warmup"][data-entry="' + entryIndex + '"][data-set="' + setIndex + '"]');
    if (btn) btn.focus({ preventScroll: true });
  }

  function alternateSuperset(entryIndex) {
    var active = S.get().activeSession;
    if (!active) return;
    var group = null;
    S.supersetRanges(active.entries).forEach(function (range) {
      if (range.end > range.start && entryIndex >= range.start && entryIndex <= range.end) group = range;
    });
    if (!group) {
      UI.toast('Link two adjacent exercises into a superset first.', 'bad');
      return;
    }
    var maxSets = 0;
    for (var i = group.start; i <= group.end; i += 1) {
      maxSets = Math.max(maxSets, active.entries[i].sets.length);
    }
    var target = null;
    for (var s = 0; s < maxSets && !target; s += 1) {
      for (var e = group.start; e <= group.end; e += 1) {
        var set = active.entries[e].sets[s];
        if (set && !set.warmup && !set.done) {
          target = { entry: e, set: s };
          break;
        }
      }
    }
    if (!target) {
      UI.toast('Superset complete. Nice work.', 'good');
      return;
    }
    var block = document.getElementById('session-entry-' + target.entry);
    if (block && block.scrollIntoView) block.scrollIntoView({ behavior: 'smooth', block: 'center' });
    var input = document.querySelector('[data-session-field="reps"][data-entry="' + target.entry + '"][data-set="' + target.set + '"]');
    if (input) {
      setTimeout(function () {
        try { input.focus({ preventScroll: true }); } catch (err) { input.focus(); }
      }, 180);
    }
  }

  /* ------------------------------------------------------------------------
     Plate calculator popover
     ------------------------------------------------------------------------ */
  var platesPop = null;
  var plateListeners = false;

  function closePlates() {
    if (!platesPop) return;
    var btn = platesPop.__btn;
    if (btn) btn.setAttribute('aria-expanded', 'false');
    if (platesPop.parentNode) platesPop.parentNode.removeChild(platesPop);
    platesPop = null;
  }

  function onPlatesPointerDown(event) {
    if (!platesPop) return;
    if (platesPop.contains(event.target)) return;
    if (event.target.closest && event.target.closest('[data-action="toggle-plates"]')) return;
    closePlates();
  }

  function onPlatesKeydown(event) {
    if (event.key === 'Escape') closePlates();
  }

  function formatPlateValue(n) {
    var v = S.round(n, 2);
    return Math.abs(v - Math.round(v)) < 0.001 ? String(Math.round(v)) : v.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
  }

  function renderPlates(entry, set) {
    if (!platesPop) return;
    var units = S.get().settings.units;
    var unitLabel = units === 'lb' ? 'lb' : 'kg';
    var total = S.toDisplayWeight(set.weightKg || 0, units);
    var math = S.plateMath(total, units);
    var body;

    if (!set.weightKg) {
      body = '<p class="plates-hint">Enter a weight to see plates per side. Empty bar: ' + formatPlateValue(math.bar) + ' ' + unitLabel + '.</p>';
    } else if (math.underBar) {
      body = '<p class="plates-hint">' + formatPlateValue(total) + ' ' + unitLabel + ' is below the ' + formatPlateValue(math.bar) + ' ' + unitLabel + ' bar.</p>';
    } else {
      var chips = math.plates.length
        ? math.plates.map(function (p) {
            return '<span class="plate-chip"><b>' + formatPlateValue(p.weight) + '</b><span>× ' + p.count + '</span></span>';
          }).join('')
        : '<span class="plates-hint">No plates needed.</span>';
      var leftover = math.remainder > 0.001
        ? 'closest ' + formatPlateValue(total - math.remainder * 2) + ' ' + unitLabel + ' · ' + formatPlateValue(math.remainder * 2) + ' ' + unitLabel + ' short'
        : 'exact load';
      body = '<div class="plates-per-side"><span class="plates-value">' + formatPlateValue(math.perSide) + '</span><span class="plates-unit">' + unitLabel + ' per side</span></div>' +
        '<div class="plates-chips">' + chips + '</div>' +
        '<div class="plates-note">' + formatPlateValue(math.bar) + ' ' + unitLabel + ' bar · ' + leftover + '</div>';
    }

    platesPop.innerHTML = '<div class="plates-pop-head"><span>Plate calculator</span><button class="plates-close" type="button" aria-label="Close plate calculator">' + icon('x', 'icon-sm') + '</button></div>' + body;
    platesPop.querySelector('.plates-close').addEventListener('click', closePlates);
  }

  function togglePlates(btn) {
    if (!btn) return;
    if (platesPop && platesPop.__btn === btn) { closePlates(); return; }
    closePlates();
    var entryIndex = parseInt(btn.getAttribute('data-entry'), 10);
    var setIndex = parseInt(btn.getAttribute('data-set'), 10);
    var entry = parseEntry(entryIndex);
    if (!entry || !entry.sets[setIndex]) return;

    var pop = document.createElement('div');
    pop.className = 'plates-pop';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', 'Plate calculator for ' + entry.name + ' set ' + (setIndex + 1));
    pop.__btn = btn;
    pop.__entry = entryIndex;
    pop.__set = setIndex;
    document.body.appendChild(pop);
    platesPop = pop;
    btn.setAttribute('aria-expanded', 'true');
    renderPlates(entry, entry.sets[setIndex]);

    var rect = btn.getBoundingClientRect();
    var width = pop.offsetWidth || 240;
    var height = pop.offsetHeight || 150;
    var left = Math.max(10, Math.min(window.innerWidth - width - 10, rect.left + rect.width / 2 - width / 2));
    var top = rect.bottom + 8;
    if (top + height > window.innerHeight - 10) top = Math.max(10, rect.top - height - 8);
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
  }

  /* ------------------------------------------------------------------------
     Finish session
     ------------------------------------------------------------------------ */
  function groupPrs(prs) {
    var order = [];
    var map = {};
    prs.forEach(function (pr) {
      if (!map[pr.exerciseId]) {
        map[pr.exerciseId] = { exerciseId: pr.exerciseId, name: pr.name, labels: [] };
        order.push(pr.exerciseId);
      }
      map[pr.exerciseId].labels.push(pr.label);
    });
    return order.map(function (id) { return map[id]; });
  }

  function finalizeSession() {
    var state = S.get();
    var active = state.activeSession;
    if (!active) return;
    var before = bestHistory();
    var entries = [];
    var prs = [];

    active.entries.forEach(function (entry) {
      var done = entry.sets.filter(function (s) { return s.done && s.reps > 0; });
      if (!done.length) return;
      var working = done.filter(function (s) { return !s.warmup; });

      var prior = before[entry.exerciseId];
      var entryPrs = [];
      if (prior && working.length) {
        var e1rm = S.bestE1rm(working);
        var weight = S.maxWeight(working);
        var reps = working.reduce(function (max, s) { return Math.max(max, s.reps); }, 0);
        if (e1rm > prior.e1rm + 0.05) {
          entryPrs.push({ label: 'e1RM ' + S.formatWeight(e1rm), kind: 'e1rm' });
        }
        if (weight > prior.weight + 0.05 && weight > 0) {
          entryPrs.push({ label: 'Top set ' + S.formatWeight(weight), kind: 'weight' });
        } else if (!entryPrs.length && reps > prior.reps && prior.reps > 0) {
          entryPrs.push({ label: reps + ' rep set', kind: 'reps' });
        }
      }
      entryPrs.forEach(function (pr) {
        prs.push({ exerciseId: entry.exerciseId, name: entry.name, label: pr.label, kind: pr.kind });
      });

      entries.push({
        exerciseId: entry.exerciseId,
        name: entry.name,
        muscle: entry.muscle,
        note: S.exerciseNote(entry.exerciseId),
        sets: done.map(function (s) {
          return { weightKg: s.weightKg || 0, reps: s.reps, rir: s.rir, warmup: !!s.warmup };
        }),
        prs: entryPrs
      });
    });

    var totalSets = entries.reduce(function (sum, entry) {
      return sum + entry.sets.filter(function (s) { return !s.warmup; }).length;
    }, 0);
    var totalVolume = entries.reduce(function (sum, entry) {
      return sum + entry.sets.reduce(function (inner, s) {
        return inner + (s.warmup ? 0 : S.setVolume(s.weightKg, s.reps));
      }, 0);
    }, 0);

    if (!totalSets) {
      UI.toast('Log at least one completed working set first.', 'bad');
      return;
    }

    var started = new Date(active.startedAt);
    var now = new Date();
    var durationSec = isFinite(started.getTime()) ? Math.max(1, Math.min(86400, Math.round((now - started) / 1000))) : 0;
    var log = {
      id: S.uid('log'),
      date: now.toISOString(),
      dayId: active.dayId,
      dayName: active.dayName,
      startedAt: active.startedAt,
      finishedAt: now.toISOString(),
      durationSec: durationSec,
      totalSets: totalSets,
      totalVolume: totalVolume,
      prs: prs,
      entries: entries
    };

    var progressions = [];
    active.entries.forEach(function (entry) {
      var working = entry.sets.filter(function (s) { return s.done && s.reps > 0 && !s.warmup; });
      if (!working.length) return;
      var target = entry.targetSets || working.length;
      var top = working.length >= target && working.every(function (s) {
        return s.reps >= entry.repMax && s.rir >= entry.rir;
      });
      var best = S.maxWeight(working);
      if (top && best > 0) {
        progressions.push({
          name: entry.name,
          text: 'Increase to ' + S.formatWeight(best + S.incrementKg(entry.exerciseId)) + ' next session. All ' + working.length + ' working sets reached ' + entry.repMax + ' reps at RIR ' + entry.rir + '+.'
        });
      } else if (top) {
        progressions.push({
          name: entry.name,
          text: 'Top of range reached. Add load or progress to a harder variation next session.'
        });
      } else {
        progressions.push({
          name: entry.name,
          text: 'Repeat ' + (best > 0 ? S.formatWeight(best) : 'bodyweight') + ' and add reps toward ' + entry.repMax + ' at RIR ' + entry.rir + '+ before increasing load.'
        });
      }
    });

    state.workoutHistory.unshift(log);
    state.activeSession = null;
    S.clearDraft();
    S.save();
    if (FC.app) FC.app.navigate('logbook');
    showSummary(log, prs, progressions, durationSec);
  }

  function finish() {
    var active = S.get().activeSession;
    if (!active) return;
    var done = active.entries.reduce(function (sum, e) {
      return sum + e.sets.filter(function (s) { return s.done && !s.warmup; }).length;
    }, 0);
    if (!done) { UI.toast('Log at least one completed working set first.', 'bad'); return; }
    var incomplete = active.entries.some(function (e) {
      var workingDone = e.sets.filter(function (s) { return s.done && !s.warmup; }).length;
      return workingDone < (e.targetSets || e.sets.length);
    });
    if (incomplete) {
      UI.confirm({
        title: 'Finish a partial session?',
        message: 'Some prescribed sets are not marked complete. Completed sets will still be saved and counted.',
        confirmLabel: 'Save session',
        onConfirm: finalizeSession
      });
      return;
    }
    finalizeSession();
  }

  function summaryText(log, grouped) {
    var lines = [
      'Workout: ' + log.dayName,
      'Date: ' + UI.fmtDate(log.date, true),
      'Total Sets: ' + log.totalSets,
      'Total Volume: ' + S.formatVolume(log.totalVolume),
      'PRs:'
    ];
    if (grouped && grouped.length) {
      grouped.forEach(function (group) {
        lines.push('🏆 ' + group.name + ' — ' + group.labels.join(' · '));
      });
    } else {
      lines.push('None this session');
    }
    return lines.join('\n');
  }

  function legacyCopy(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '0';
    area.style.left = '-9999px';
    document.body.appendChild(area);
    var ok = false;
    try {
      area.select();
      area.setSelectionRange(0, text.length);
      ok = !!(document.execCommand && document.execCommand('copy'));
    } catch (err) {
      ok = false;
    }
    document.body.removeChild(area);
    return ok;
  }

  function copyToClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        return navigator.clipboard.writeText(text).then(function () {
          return true;
        }, function () {
          return legacyCopy(text);
        });
      } catch (err) {
        return Promise.resolve(legacyCopy(text));
      }
    }
    return Promise.resolve(legacyCopy(text));
  }

  function showSummary(log, prs, progressions, durationSec) {
    var grouped = groupPrs(prs);
    var body = '<div class="session-summary-hero"><div class="big">' + log.totalSets + ' working sets</div><div class="muted">logged · ' + esc(S.formatVolume(log.totalVolume)) + ' total volume</div></div>' +
      '<div class="summary-stats">' +
        '<div class="summary-stat"><div class="label">Working sets</div><div class="value">' + log.totalSets + '</div></div>' +
        '<div class="summary-stat"><div class="label">Volume lifted</div><div class="value">' + esc(S.formatVolume(log.totalVolume)) + '</div></div>' +
        '<div class="summary-stat"><div class="label">Duration</div><div class="value">' + esc(UI.fmtDuration(durationSec)) + '</div></div>' +
      '</div>' +
      '<p class="help" style="margin:-4px 0 14px">Warm-up sets are excluded from working volume, PRs and progression.</p>' +
      '<h4 style="font-size:.8125rem;font-weight:600;margin-bottom:8px">New personal records</h4>' +
      (grouped.length
        ? '<div class="pr-list">' + grouped.map(function (group) {
            return '<div class="pr-chip">' + icon('trend', 'icon-sm') + '<span><strong>' + esc(group.name) + '</strong> · ' + esc(group.labels.join(' · ')) + '</span><span class="pr-badge">🏆 PR</span></div>';
          }).join('') + '</div>'
        : '<p class="help" style="margin-bottom:14px">No all-time PRs this session. The volume and reps still count toward the block.</p>') +
      '<h4 style="font-size:.8125rem;font-weight:600;margin:18px 0 8px">Next-session targets</h4>' +
      '<div class="progression-list">' + progressions.map(function (p) {
        return '<div class="progression-row">' + icon('arrow', 'icon-sm') + '<span><strong>' + esc(p.name) + '</strong> — ' + esc(p.text) + '</span></div>';
      }).join('') + '</div>' +
      '<p class="help" style="margin-top:14px">Saved to your logbook. PREVIOUS values and pre-filled weights update the next time you open ' + esc(log.dayName) + '.</p>';

    UI.openModal({
      title: 'Session complete',
      subtitle: log.dayName + ' · ' + UI.fmtDate(log.date),
      size: 'md',
      body: body,
      footer: '<button class="btn btn-outline" type="button" data-summary-close>Close</button>' +
        '<button class="btn btn-outline" type="button" data-summary-copy>Copy Summary</button>' +
        '<button class="btn btn-primary" type="button" data-summary-logbook>Open logbook ' + icon('arrow') + '</button>',
      onMount: function (modal) {
        var copyBtn = modal.querySelector('[data-summary-copy]');
        var resetTimer = null;
        modal.querySelector('[data-summary-close]').addEventListener('click', function () { UI.closeModal(); });
        modal.querySelector('[data-summary-logbook]').addEventListener('click', function () {
          UI.closeModal();
          if (FC.app) FC.app.navigate('logbook');
        });
        copyBtn.addEventListener('click', function () {
          copyToClipboard(summaryText(log, grouped)).then(function (ok) {
            if (!ok) {
              UI.toast('Could not copy workout summary.', 'bad');
              return;
            }
            copyBtn.textContent = 'Copied!';
            copyBtn.classList.add('is-copied');
            if (resetTimer) clearTimeout(resetTimer);
            resetTimer = setTimeout(function () {
              if (copyBtn.isConnected) {
                copyBtn.textContent = 'Copy Summary';
                copyBtn.classList.remove('is-copied');
              }
              resetTimer = null;
            }, 1800);
          });
        });
      }
    });
  }

  /* ------------------------------------------------------------------------
     Mount / unmount
     ------------------------------------------------------------------------ */
  function mounted() {
    if (!plateListeners) {
      window.addEventListener('scroll', closePlates, true);
      window.addEventListener('resize', closePlates);
      document.addEventListener('pointerdown', onPlatesPointerDown, true);
      document.addEventListener('keydown', onPlatesKeydown);
      plateListeners = true;
    }
    if (elapsedInterval) clearInterval(elapsedInterval);
    elapsedInterval = setInterval(function () {
      var active = S.get().activeSession;
      if (!active) { clearInterval(elapsedInterval); elapsedInterval = null; return; }
      var started = new Date(active.startedAt);
      if (!isFinite(started.getTime())) return;
      var elapsed = Math.max(0, (Date.now() - started.getTime()) / 1000);
      document.querySelectorAll('[data-session-elapsed]').forEach(function (el) { el.textContent = UI.fmtClock(elapsed); });
    }, 1000);
  }

  function unmount() {
    closePlates();
    if (plateListeners) {
      window.removeEventListener('scroll', closePlates, true);
      window.removeEventListener('resize', closePlates);
      document.removeEventListener('pointerdown', onPlatesPointerDown, true);
      document.removeEventListener('keydown', onPlatesKeydown);
      plateListeners = false;
    }
    if (elapsedInterval) { clearInterval(elapsedInterval); elapsedInterval = null; }
  }

  FC.session = {
    start: start,
    render: render,
    setField: setField,
    copyPreviousSet: copyPreviousSet,
    toggleSet: toggleSet,
    toggleWarmup: toggleWarmup,
    alternateSuperset: alternateSuperset,
    addSet: addSet,
    setNote: setNote,
    togglePlates: togglePlates,
    closePlates: closePlates,
    finish: finish,
    discard: discard,
    mounted: mounted,
    unmount: unmount,
    updateLiveMetrics: updateLiveMetrics
  };
})();
