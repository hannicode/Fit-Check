/* FitCheck — workout session, double progression logging and rest timer. */
(function () {
  'use strict';

  var FC = window.FC = window.FC || {};
  var D = FC.data;
  var S = FC.store;
  var UI = FC.ui;

  var esc = UI.esc;
  var icon = UI.icon;
  var fmtRest = UI.fmtRest;

  var timer = {
    running: false,
    paused: false,
    endAt: 0,
    remainingMs: 0,
    total: 0,
    interval: null
  };
  var elapsedInterval = null;

  /* ------------------------------------------------------------------------
     Session construction
     ------------------------------------------------------------------------ */
  function buildSession(day) {
    var entries = day.exercises.map(function (ex) {
      var last = S.lastEntryForExercise(ex.exerciseId);
      var autoProgressed = false;
      var baseWeight = 0;
      if (last && last.sets.length) {
        baseWeight = S.maxWeight(last.sets);
        if (S.hitTopRange(last.sets, ex.repMax) && baseWeight > 0) {
          baseWeight = S.round(baseWeight + S.incrementKg(ex.exerciseId), 2);
          autoProgressed = true;
        }
      }
      var sets = [];
      for (var i = 0; i < ex.sets; i += 1) {
        var weight = baseWeight;
        if (!autoProgressed && last && last.sets.length) {
          var prev = last.sets[i] || last.sets[last.sets.length - 1];
          weight = prev.weightKg;
        }
        sets.push({
          weightKg: weight,
          reps: 0,
          rir: ex.rir,
          done: false
        });
      }
      return {
        programExerciseId: ex.id,
        exerciseId: ex.exerciseId,
        name: ex.name,
        muscle: ex.muscle,
        secondary: (ex.secondary || []).slice(),
        targetSets: ex.sets,
        repMin: ex.repMin,
        repMax: ex.repMax,
        rir: ex.rir,
        rest: ex.rest,
        autoProgressed: autoProgressed,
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
    state.logs = state.logs;
    S.save();
    stopTimer(true);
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
        S.save();
        stopTimer(true);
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

  function statusForEntry(entry) {
    var last = S.lastEntryForExercise(entry.exerciseId);
    var doneSets = entry.sets.filter(function (s) { return s.done && s.reps > 0; });
    var target = entry.targetSets || entry.sets.length;
    var topNow = doneSets.length >= target && doneSets.length > 0 && doneSets.every(function (s) { return s.reps >= entry.repMax; });
    var suggestion = null;
    if (topNow) {
      var best = S.maxWeight(doneSets);
      suggestion = {
        kind: 'top',
        weight: best > 0 ? S.round(best + S.incrementKg(entry.exerciseId), 2) : null,
        text: best > 0
          ? 'Top of range across all ' + doneSets.length + ' working sets. Next session: increase to ' + S.formatWeight(best + S.incrementKg(entry.exerciseId)) + '.'
          : 'Top of range across all working sets. Next session: add load or slow the tempo.'
      };
    } else if (last && S.hitTopRange(last.sets, entry.repMax)) {
      var lastBest = S.maxWeight(last.sets);
      suggestion = {
        kind: 'note',
        weight: lastBest > 0 ? S.round(lastBest + S.incrementKg(entry.exerciseId), 2) : null,
        text: lastBest > 0
          ? 'Last session reached the top of the range. Weight auto-loaded at +' + S.formatWeight(S.incrementKg(entry.exerciseId), null, true) + '. Build back to ' + entry.repMax + ' reps.'
          : 'Last session reached the top of the range. Add reps or use a harder variation.'
      };
    } else if (!last) {
      suggestion = { kind: 'note', weight: null, text: 'First time logging this movement. Choose a load that leaves about ' + entry.rir + ' reps in reserve.' };
    }
    return { last: last, topNow: topNow, suggestion: suggestion };
  }

  function restTimerCardMarkup(defaultRest) {
    var active = S.get().activeSession;
    var running = timer.running || timer.paused;
    var label = timer.running ? 'Counting down' : timer.paused ? 'Paused' : 'Ready';
    return '<div class="card card-pad timer-card" data-timer-card>' +
      '<div class="card-kicker">Rest timer</div>' +
      '<div class="timer-label" data-timer-status>' + label + '</div>' +
      '<div class="timer-big" data-timer-display>' + timerDisplayText() + '</div>' +
      '<div class="timer-buttons">' +
        (running
          ? '<button class="btn btn-outline btn-sm" type="button" data-action="timer-pause">' + icon(timer.paused ? 'play' : 'pause', 'icon-sm') + (timer.paused ? ' Resume' : ' Pause') + '</button>' +
            '<button class="btn btn-ghost btn-sm" type="button" data-action="timer-add">+15s</button>' +
            '<button class="btn btn-ghost btn-sm" type="button" data-action="timer-skip">Skip</button>'
          : '<button class="btn btn-outline btn-sm" type="button" data-action="start-rest" data-rest="' + (defaultRest || 90) + '">' + icon('timer', 'icon-sm') + ' Start ' + fmtRest(defaultRest || 90) + '</button>' +
            '<button class="btn btn-ghost btn-sm" type="button" data-action="timer-add" disabled>+15s</button>') +
      '</div>' +
      (active ? '<p class="help" style="margin-top:10px">Rest is prescribed per exercise. Marking a set complete starts it automatically.</p>' : '') +
    '</div>';
  }

  function render() {
    var state = S.get();
    var active = state.activeSession;
    if (!active) return '';
    var units = state.settings.units;
    var day = findDay(active.dayId);
    var totalSets = active.entries.reduce(function (sum, e) { return sum + e.sets.length; }, 0);
    var doneSets = active.entries.reduce(function (sum, e) { return sum + e.sets.filter(function (s) { return s.done; }).length; }, 0);
    var doneEntries = active.entries.reduce(function (sum, e) {
      return sum + (e.sets.some(function (s) { return s.done; }) ? 1 : 0);
    }, 0);
    var volume = active.entries.reduce(function (sum, e) {
      return sum + e.sets.reduce(function (inner, s) { return inner + (s.done ? (s.weightKg || 0) * (s.reps || 0) : 0); }, 0);
    }, 0);
    var percent = totalSets ? Math.round(doneSets / totalSets * 100) : 0;
    var started = new Date(active.startedAt);
    var elapsed = Math.max(0, (Date.now() - started.getTime()) / 1000);
    var defaultRest = 90;
    var unfinished = active.entries.filter(function (e) { return e.sets.some(function (s) { return !s.done; }); })[0];
    if (unfinished && unfinished.rest) defaultRest = unfinished.rest;

    var blocks = active.entries.map(function (entry, entryIndex) {
      var status = statusForEntry(entry);
      var last = status.last;
      var rows = entry.sets.map(function (set, setIndex) {
        var prev = last && last.sets[setIndex] ? last.sets[setIndex] : (last && last.sets[last.sets.length - 1]);
        var top = set.done && set.reps >= entry.repMax;
        return '<tr class="set-row' + (set.done ? ' is-done' : '') + (top ? ' is-top' : '') + '">' +
          '<td><span class="set-num">' + String(setIndex + 1).padStart(2, '0') + '</span></td>' +
          '<td><span class="set-prev">' + (prev ? esc(S.formatWeight(prev.weightKg, units, false) + ' × ' + prev.reps) : '—') + '</span></td>' +
          '<td><input class="set-input" type="number" inputmode="decimal" min="0" step="0.5" placeholder="BW" value="' + esc(displayWeightValue(set.weightKg)) + '" data-session-field="weight" data-entry="' + entryIndex + '" data-set="' + setIndex + '" aria-label="' + esc(entry.name + ' set ' + (setIndex + 1) + ' weight in ' + (units === 'lb' ? 'pounds' : 'kilograms')) + '"></td>' +
          '<td><input class="set-input" type="number" inputmode="numeric" min="0" max="100" step="1" placeholder="' + entry.repMin + '–' + entry.repMax + '" value="' + (set.reps > 0 ? set.reps : '') + '" data-session-field="reps" data-entry="' + entryIndex + '" data-set="' + setIndex + '" aria-label="' + esc(entry.name + ' set ' + (setIndex + 1) + ' reps') + '"></td>' +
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
            '<div class="ex-block-presc"><span>' + entry.targetSets + ' × ' + entry.repMin + '–' + entry.repMax + '</span><span>RIR ' + entry.rir + '</span><span>rest ' + fmtRest(entry.rest) + '</span><span class="tag" style="padding:0 5px;font-size:.5625rem">' + esc(D.muscleName(entry.muscle)) + '</span></div>' +
          '</div>' +
          '<div class="ex-block-tools">' +
            (entry.rest > 0 ? '<button class="icon-btn square subtle" type="button" data-action="start-rest" data-rest="' + entry.rest + '" aria-label="Start ' + fmtRest(entry.rest) + ' rest timer">' + icon('timer', 'icon-sm') + '</button>' : '') +
          '</div>' +
        '</div>' +
        (status.suggestion ? '<div class="suggest ' + (status.suggestion.kind === 'top' ? 'top' : 'note') + '">' + icon(status.suggestion.kind === 'top' ? 'trend' : 'dots') + '<span>' + esc(status.suggestion.text) + '</span></div>' : '') +
        '<table class="set-table">' +
          '<thead><tr><th>Set</th><th>Previous</th><th>' + (units === 'lb' ? 'Lbs' : 'Kg') + '</th><th>Reps</th><th>RIR</th><th>Done</th></tr></thead>' +
          '<tbody>' + rows + '</tbody>' +
        '</table>' +
        '<div class="set-foot">' +
          '<button class="btn btn-ghost btn-sm add-set" type="button" data-action="add-set" data-entry="' + entryIndex + '">' + icon('plus', 'icon-sm') + ' Add set</button>' +
          '<span class="prev-note">' + (last ? 'Last: ' + esc(UI.fmtDateShort(last.date)) + ' · ' + esc(topSetSummary(last.sets, units)) : 'No previous session') + '</span>' +
        '</div>' +
      '</article>';
    }).join('');

    var navLinks = active.entries.map(function (entry, index) {
      var complete = entry.sets.every(function (s) { return s.done; });
      return '<a class="session-ex-link' + (complete ? ' is-complete' : '') + '" href="#session-entry-' + index + '"><span>' + esc(entry.name) + '</span><span class="mono">' + entry.sets.filter(function (s) { return s.done; }).length + '/' + entry.sets.length + '</span></a>';
    }).join('');

    return '<div class="shell session-page" style="padding-inline:0">' +
      '<div class="session-head">' +
        '<div>' +
          '<span class="eyebrow">Live session · ' + esc(UI.fmtDate(active.startedAt)) + '</span>' +
          '<h1 class="session-title">' + esc(active.dayName) + '</h1>' +
          '<div class="session-sub">' +
            '<span class="pill">' + icon('timer', 'icon-sm') + ' <span data-session-elapsed>' + UI.fmtClock(elapsed) + '</span></span>' +
            '<span class="pill">' + doneSets + ' / ' + totalSets + ' sets</span>' +
            '<span class="pill">' + (doneEntries) + ' / ' + active.entries.length + ' movements started</span>' +
          '</div>' +
        '</div>' +
        '<div class="session-actions">' +
          '<button class="btn btn-primary" type="button" data-action="finish-session">' + icon('check', 'icon-sm') + ' Finish workout</button>' +
          '<button class="btn btn-ghost" type="button" data-action="discard-session">Discard</button>' +
        '</div>' +
      '</div>' +

      '<div class="session-grid">' +
        '<div class="session-list">' + blocks + '</div>' +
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
            '<div style="display:flex;gap:8px;margin-top:12px">' +
              '<button class="btn btn-primary btn-sm" type="button" data-action="finish-session" style="flex:1">Finish</button>' +
              '<button class="btn btn-ghost btn-sm" type="button" data-action="discard-session">Discard</button>' +
            '</div>' +
          '</section>' +
          restTimerCardMarkup(defaultRest) +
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
      set.weightKg = Math.max(0, S.toKg(value, S.get().settings.units));
    } else if (field === 'reps') {
      set.reps = S.clamp(Math.round(S.num(value, 0)), 0, 100);
    } else if (field === 'rir') {
      set.rir = S.clamp(Math.round(S.num(value, 2)), 0, 5);
    }
    S.save();
    updateLiveMetrics();
  }

  function updateLiveMetrics() {
    var active = S.get().activeSession;
    if (!active) return;
    var total = active.entries.reduce(function (sum, e) { return sum + e.sets.length; }, 0);
    var done = active.entries.reduce(function (sum, e) { return sum + e.sets.filter(function (s) { return s.done; }).length; }, 0);
    var volume = active.entries.reduce(function (sum, e) {
      return sum + e.sets.reduce(function (inner, s) { return inner + (s.done ? (s.weightKg || 0) * (s.reps || 0) : 0); }, 0);
    }, 0);
    var percent = total ? Math.round(done / total * 100) : 0;
    document.querySelectorAll('[data-live-sets]').forEach(function (el) { el.textContent = done + ' / ' + total; });
    document.querySelectorAll('[data-live-volume]').forEach(function (el) { el.textContent = S.formatVolume(volume); });
    document.querySelectorAll('[data-live-percent]').forEach(function (el) { el.style.width = percent + '%'; });
    document.querySelectorAll('[data-live-percent-label]').forEach(function (el) { el.textContent = percent; });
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
    S.save();
    if (FC.app) FC.app.refresh();
    if (set.done) {
      var btn = document.querySelector('[data-action="toggle-set"][data-entry="' + entryIndex + '"][data-set="' + setIndex + '"]');
      if (btn) btn.focus({ preventScroll: true });
      if (entry.rest > 0) startRest(entry.rest);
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
      done: false
    });
    S.save();
    if (FC.app) FC.app.refresh();
    var input = document.querySelector('[data-session-field="reps"][data-entry="' + entryIndex + '"][data-set="' + (entry.sets.length - 1) + '"]');
    if (input) input.focus();
  }

  /* ------------------------------------------------------------------------
     Rest timer
     ------------------------------------------------------------------------ */
  function timerDisplayText(ms) {
    var value = ms == null ? (timer.running ? Math.max(0, timer.endAt - Date.now()) : timer.remainingMs) : ms;
    return UI.fmtClock(Math.ceil(Math.max(0, value) / 1000));
  }

  function updateTimerDisplays() {
    var text = timerDisplayText();
    document.querySelectorAll('[data-timer-display]').forEach(function (el) { el.textContent = text; });
  }

  function renderDock() {
    var dock = document.getElementById('timer-dock');
    if (!dock) return;
    var visible = timer.running || timer.paused;
    dock.hidden = !visible;
    if (!visible) { dock.innerHTML = ''; return; }
    dock.innerHTML = '<div class="dock-inner">' +
      '<span class="dock-pulse" aria-hidden="true"></span>' +
      '<span class="dock-label">Rest</span>' +
      '<span class="dock-time" data-timer-display>' + timerDisplayText() + '</span>' +
      '<div class="dock-btns">' +
        '<button class="icon-btn" type="button" data-action="timer-pause" aria-label="' + (timer.paused ? 'Resume rest timer' : 'Pause rest timer') + '">' + icon(timer.paused ? 'play' : 'pause', 'icon-sm') + '</button>' +
        '<button class="icon-btn" type="button" data-action="timer-add" aria-label="Add 15 seconds">+15</button>' +
        '<button class="icon-btn" type="button" data-action="timer-skip" aria-label="Skip rest timer">' + icon('x', 'icon-sm') + '</button>' +
      '</div>' +
    '</div>';
    refreshTimerCard();
  }

  function refreshTimerCard() {
    var card = document.querySelector('[data-timer-card]');
    if (!card) return;
    var active = S.get().activeSession;
    if (!active) return;
    var unfinished = active.entries.filter(function (e) { return e.sets.some(function (s) { return !s.done; }); })[0];
    var defaultRest = unfinished && unfinished.rest ? unfinished.rest : 90;
    card.outerHTML = restTimerCardMarkup(defaultRest);
    updateTimerDisplays();
  }

  function tickTimer() {
    if (!timer.running) return;
    var remaining = timer.endAt - Date.now();
    if (remaining <= 0) {
      finishRest();
      return;
    }
    updateTimerDisplays();
  }

  function startRest(seconds) {
    var active = S.get().activeSession;
    if (!active) return;
    var secs = Math.max(5, Math.min(1200, Math.round(seconds || 90)));
    timer.total = secs;
    timer.remainingMs = secs * 1000;
    timer.endAt = Date.now() + secs * 1000;
    timer.running = true;
    timer.paused = false;
    if (timer.interval) clearInterval(timer.interval);
    timer.interval = setInterval(tickTimer, 250);
    renderDock();
    updateTimerDisplays();
    UI.toast('Rest started · ' + fmtRest(secs));
  }

  function pauseResume() {
    if (!timer.running && !timer.paused) return;
    if (timer.running) {
      timer.remainingMs = Math.max(0, timer.endAt - Date.now());
      timer.running = false;
      timer.paused = true;
      if (timer.interval) { clearInterval(timer.interval); timer.interval = null; }
    } else {
      timer.endAt = Date.now() + timer.remainingMs;
      timer.running = true;
      timer.paused = false;
      if (timer.interval) clearInterval(timer.interval);
      timer.interval = setInterval(tickTimer, 250);
    }
    renderDock();
    updateTimerDisplays();
  }

  function addTime() {
    if (!timer.running && !timer.paused) {
      startRest(90);
      return;
    }
    if (timer.running) timer.endAt += 15000;
    else timer.remainingMs += 15000;
    renderDock();
    updateTimerDisplays();
  }

  function finishRest() {
    if (timer.interval) { clearInterval(timer.interval); timer.interval = null; }
    timer.running = false;
    timer.paused = false;
    timer.remainingMs = 0;
    renderDock();
    updateTimerDisplays();
    refreshTimerCard();
    beep();
    UI.toast('Rest complete — next set ready.', 'good');
  }

  function stopTimer(silent) {
    if (timer.interval) { clearInterval(timer.interval); timer.interval = null; }
    timer.running = false;
    timer.paused = false;
    timer.remainingMs = 0;
    timer.total = 0;
    renderDock();
    updateTimerDisplays();
    if (!silent) refreshTimerCard();
  }

  function beep() {
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      var ctx = new Ctx();
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.16);
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.16, ctx.currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.5);
      setTimeout(function () { try { ctx.close(); } catch (err) { /* noop */ } }, 700);
    } catch (err) { /* audio is optional */ }
  }

  /* ------------------------------------------------------------------------
     Finish session
     ------------------------------------------------------------------------ */
  function priorBests() {
    var map = {};
    S.get().logs.forEach(function (log) {
      (log.entries || []).forEach(function (entry) {
        var current = map[entry.exerciseId] || { e1rm: 0, weight: 0, reps: 0 };
        var e1rm = S.bestE1rm(entry.sets);
        var weight = S.maxWeight(entry.sets);
        var reps = entry.sets.reduce(function (max, s) { return Math.max(max, s.reps); }, 0);
        map[entry.exerciseId] = {
          e1rm: Math.max(current.e1rm, e1rm),
          weight: Math.max(current.weight, weight),
          reps: Math.max(current.reps, reps)
        };
      });
    });
    return map;
  }

  function finalizeSession() {
    var state = S.get();
    var active = state.activeSession;
    if (!active) return;
    var entries = [];
    active.entries.forEach(function (entry) {
      var done = entry.sets.filter(function (s) { return s.done && s.reps > 0; });
      if (!done.length) return;
      entries.push({
        exerciseId: entry.exerciseId,
        name: entry.name,
        muscle: entry.muscle,
        sets: done.map(function (s) {
          return { weightKg: s.weightKg || 0, reps: s.reps, rir: s.rir };
        })
      });
    });
    if (!entries.length) {
      UI.toast('Log at least one completed set first.', 'bad');
      return;
    }

    var before = priorBests();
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
      entries: entries
    };

    var prs = [];
    entries.forEach(function (entry) {
      var prev = before[entry.exerciseId];
      if (!prev) return;
      var e1rm = S.bestE1rm(entry.sets);
      var weight = S.maxWeight(entry.sets);
      var reps = entry.sets.reduce(function (max, s) { return Math.max(max, s.reps); }, 0);
      if (e1rm > prev.e1rm + 0.05) {
        prs.push({ name: entry.name, label: 'e1RM ' + S.formatWeight(e1rm), icon: 'trend' });
      } else if (weight > prev.weight + 0.05 && weight > 0) {
        prs.push({ name: entry.name, label: 'Top set ' + S.formatWeight(weight), icon: 'trend' });
      } else if (reps > prev.reps && prev.reps > 0) {
        prs.push({ name: entry.name, label: 'Rep PR · ' + reps + ' reps', icon: 'trend' });
      }
    });

    var progressions = [];
    active.entries.forEach(function (entry) {
      var done = entry.sets.filter(function (s) { return s.done && s.reps > 0; });
      if (!done.length) return;
      var target = entry.targetSets || done.length;
      var top = done.length >= target && done.every(function (s) { return s.reps >= entry.repMax; });
      var best = S.maxWeight(done);
      if (top && best > 0) {
        progressions.push({
          name: entry.name,
          text: 'Increase to ' + S.formatWeight(best + S.incrementKg(entry.exerciseId)) + ' next session. All ' + done.length + ' working sets reached ' + entry.repMax + ' reps.'
        });
      } else if (top) {
        progressions.push({
          name: entry.name,
          text: 'Top of range reached. Add load or progress to a harder variation next session.'
        });
      } else {
        progressions.push({
          name: entry.name,
          text: 'Repeat ' + (best > 0 ? S.formatWeight(best) : 'bodyweight') + ' and add reps toward ' + entry.repMax + ' across all sets before increasing load.'
        });
      }
    });

    state.logs.unshift(log);
    state.activeSession = null;
    S.save();
    stopTimer(true);
    if (FC.app) FC.app.navigate('progress');
    showSummary(log, prs, progressions, durationSec);
  }

  function finish() {
    var active = S.get().activeSession;
    if (!active) return;
    var done = active.entries.reduce(function (sum, e) { return sum + e.sets.filter(function (s) { return s.done; }).length; }, 0);
    if (!done) { UI.toast('Log at least one completed set first.', 'bad'); return; }
    var incomplete = active.entries.some(function (e) {
      return e.sets.filter(function (s) { return s.done; }).length < (e.targetSets || e.sets.length);
    });
    if (incomplete) {
      UI.confirm({
        title: 'Finish a partial session?',
        message: 'Some prescribed sets are not marked complete. Completed sets will still be saved and counted.',
        confirmLabel: 'Finish session',
        onConfirm: finalizeSession
      });
      return;
    }
    finalizeSession();
  }

  function showSummary(log, prs, progressions, durationSec) {
    var body = '<div class="session-summary-hero"><div class="big">' + S.logSets(log) + ' sets</div><div class="muted">logged · ' + esc(S.formatVolume(S.logVolume(log))) + ' total volume</div></div>' +
      '<div class="summary-stats">' +
        '<div class="summary-stat"><div class="label">Sets</div><div class="value">' + S.logSets(log) + '</div></div>' +
        '<div class="summary-stat"><div class="label">Volume</div><div class="value">' + esc(S.formatVolume(S.logVolume(log))) + '</div></div>' +
        '<div class="summary-stat"><div class="label">Duration</div><div class="value">' + esc(UI.fmtDuration(durationSec)) + '</div></div>' +
      '</div>' +
      '<h4 style="font-size:.8125rem;font-weight:600;margin-bottom:8px">New personal records</h4>' +
      (prs.length
        ? '<div class="pr-list">' + prs.map(function (pr) {
            return '<div class="pr-chip">' + icon('trend', 'icon-sm') + '<span><strong>' + esc(pr.name) + '</strong> · ' + esc(pr.label) + '</span></div>';
          }).join('') + '</div>'
        : '<p class="help" style="margin-bottom:14px">No all-time PRs this session. The volume and reps still count toward the block.</p>') +
      '<h4 style="font-size:.8125rem;font-weight:600;margin:18px 0 8px">Next-session targets</h4>' +
      '<div class="progression-list">' + progressions.map(function (p) {
        return '<div class="progression-row">' + icon('arrow', 'icon-sm') + '<span><strong>' + esc(p.name) + '</strong> — ' + esc(p.text) + '</span></div>';
      }).join('') + '</div>';

    UI.openModal({
      title: 'Session complete',
      subtitle: log.dayName + ' · ' + UI.fmtDate(log.date),
      size: 'md',
      body: body,
      footer: '<button class="btn btn-outline" type="button" data-summary-close>Close</button>' +
        '<button class="btn btn-primary" type="button" data-summary-progress>View progress ' + icon('arrow') + '</button>',
      onMount: function (modal) {
        modal.querySelector('[data-summary-close]').addEventListener('click', function () { UI.closeModal(); });
        modal.querySelector('[data-summary-progress]').addEventListener('click', function () {
          UI.closeModal();
          if (FC.app) FC.app.navigate('progress');
        });
      }
    });
  }

  /* ------------------------------------------------------------------------
     Mount / unmount
     ------------------------------------------------------------------------ */
  function mounted() {
    updateTimerDisplays();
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
    if (elapsedInterval) { clearInterval(elapsedInterval); elapsedInterval = null; }
  }

  FC.session = {
    start: start,
    render: render,
    setField: setField,
    toggleSet: toggleSet,
    addSet: addSet,
    finish: finish,
    discard: discard,
    startRest: startRest,
    pauseResume: pauseResume,
    addTime: addTime,
    skipRest: finishRest,
    stopTimer: stopTimer,
    mounted: mounted,
    unmount: unmount,
    updateLiveMetrics: updateLiveMetrics
  };
})();
