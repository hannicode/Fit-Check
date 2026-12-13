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
    var entries = day.exercises.map(function (ex) {
      var last = S.lastEntryForExercise(ex.exerciseId);
      var sets = [];
      for (var i = 0; i < ex.sets; i += 1) {
        var prev = last && last.sets.length ? (last.sets[i] || last.sets[last.sets.length - 1]) : null;
        sets.push({
          weightKg: prev ? prev.weightKg : 0,
          reps: 0,
          rir: ex.rir,
          done: false,
          prefilled: !!prev && (prev.weightKg || 0) > 0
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

  function previousMarkup(prev, units) {
    if (!prev) return '<span class="set-prev">—</span>';
    var weight = prev.weightKg > 0 ? S.formatWeight(prev.weightKg, units, true) : 'BW';
    var full = weight + ' × ' + prev.reps + ' @ ' + prev.rir + ' RIR';
    return '<span class="set-prev" title="' + esc(full) + '">' + esc(weight + ' × ' + prev.reps) +
      '<span class="set-prev-rir"> @ ' + prev.rir + ' RIR</span></span>';
  }

  function bestHistory() {
    var map = {};
    S.get().workoutHistory.forEach(function (log) {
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

  function setBeatsRecord(set, prior) {
    if (!prior || !set.done || set.reps <= 0) return false;
    var e1rm = S.estimated1RM(set.weightKg, set.reps);
    if (set.weightKg > prior.weight + 0.001) return true;
    if (e1rm > prior.e1rm + 0.05) return true;
    if (set.weightKg <= 0 && prior.reps > 0 && set.reps > prior.reps) return true;
    return false;
  }

  function statusForEntry(entry) {
    var last = S.lastEntryForExercise(entry.exerciseId);
    var lastTop = !!(last && last.sets.length >= entry.targetSets && S.hitTopRange(last.sets, entry.repMax, entry.rir));
    var lastBest = last ? S.maxWeight(last.sets) : 0;
    var suggested = lastTop && lastBest > 0 ? S.round(lastBest + S.incrementKg(entry.exerciseId), 2) : null;
    var suggestion = null;

    if (!last) {
      suggestion = {
        kind: 'note',
        text: 'First time logging this movement. Choose a load that leaves about ' + entry.rir + ' reps in reserve.'
      };
    }

    return { last: last, lastTop: lastTop, suggested: suggested, suggestion: suggestion };
  }

  function render() {
    var state = S.get();
    var active = state.activeSession;
    if (!active) return '';
    var units = state.settings.units;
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
    var bestMap = bestHistory();
    var livePrCount = 0;

    var blocks = active.entries.map(function (entry, entryIndex) {
      var status = statusForEntry(entry);
      var last = status.last;
      var prior = bestMap[entry.exerciseId] || null;

      var rows = entry.sets.map(function (set, setIndex) {
        var prev = last && last.sets[setIndex] ? last.sets[setIndex] : (last && last.sets[last.sets.length - 1]);
        var isPr = setBeatsRecord(set, prior);
        if (isPr) livePrCount += 1;
        var top = set.done && set.reps >= entry.repMax;
        return '<tr class="set-row' + (set.done ? ' is-done' : '') + (top ? ' is-top' : '') + (isPr ? ' is-pr' : '') + '">' +
          '<td><span class="set-num">' + String(setIndex + 1).padStart(2, '0') + '</span>' + (isPr ? '<span class="pr-badge">🏆 PR</span>' : '') + '</td>' +
          '<td>' + previousMarkup(prev, units) + '</td>' +
          '<td><input class="set-input' + (set.prefilled ? ' is-prefilled' : '') + '" type="number" inputmode="decimal" min="0" step="0.5" placeholder="BW" value="' + esc(displayWeightValue(set.weightKg)) + '" data-session-field="weight" data-entry="' + entryIndex + '" data-set="' + setIndex + '" aria-label="' + esc(entry.name + ' set ' + (setIndex + 1) + ' weight in ' + (units === 'lb' ? 'pounds' : 'kilograms')) + '"></td>' +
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
            '<div class="ex-block-presc"><span>' + entry.targetSets + ' × ' + entry.repMin + '–' + entry.repMax + '</span><span>RIR ' + entry.rir + '</span><span>rest ' + UI.fmtRest(entry.rest) + '</span><span class="tag" style="padding:0 5px;font-size:.5625rem">' + esc(D.muscleName(entry.muscle)) + '</span></div>' +
            (status.lastTop ? '<div class="progression-cue" title="' + esc(status.suggested ? 'Next load around ' + S.formatWeight(status.suggested) : 'Progress the load next session') + '">' + icon('trend', 'icon-sm') + ' ↑ Increase weight next</div>' : '') +
          '</div>' +
        '</div>' +
        (status.suggestion ? '<div class="suggest note">' + icon('dots') + '<span>' + esc(status.suggestion.text) + '</span></div>' : '') +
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
            (livePrCount ? '<span class="pill pr-pill">🏆 ' + livePrCount + ' PR' + (livePrCount > 1 ? 's' : '') + '</span>' : '') +
          '</div>' +
        '</div>' +
        '<div class="session-actions">' +
          '<button class="btn btn-primary" type="button" data-action="finish-session">' + icon('check', 'icon-sm') + ' Complete &amp; Save Session</button>' +
          '<button class="btn btn-ghost" type="button" data-action="discard-session">Discard</button>' +
        '</div>' +
      '</div>' +

      '<div class="session-grid">' +
        '<div class="session-list">' +
          blocks +
          '<div class="session-complete-bar">' +
            '<div class="complete-copy">' +
              '<div class="card-kicker">Session control</div>' +
              '<div class="complete-title">' + doneSets + ' / ' + totalSets + ' sets · ' + esc(S.formatVolume(volume)) + ' logged</div>' +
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
      set.weightKg = Math.max(0, S.toKg(value, S.get().settings.units));
      set.prefilled = false;
      var input = document.querySelector('[data-session-field="weight"][data-entry="' + entryIndex + '"][data-set="' + setIndex + '"]');
      if (input) input.classList.remove('is-prefilled');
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
      prefilled: !!(target && target.weightKg > 0)
    });
    S.save();
    if (FC.app) FC.app.refresh();
    var input = document.querySelector('[data-session-field="reps"][data-entry="' + entryIndex + '"][data-set="' + (entry.sets.length - 1) + '"]');
    if (input) input.focus();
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

      var prior = before[entry.exerciseId];
      var entryPrs = [];
      if (prior) {
        var e1rm = S.bestE1rm(done);
        var weight = S.maxWeight(done);
        var reps = done.reduce(function (max, s) { return Math.max(max, s.reps); }, 0);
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
        sets: done.map(function (s) {
          return { weightKg: s.weightKg || 0, reps: s.reps, rir: s.rir };
        }),
        prs: entryPrs
      });
    });

    if (!entries.length) {
      UI.toast('Log at least one completed set first.', 'bad');
      return;
    }

    var started = new Date(active.startedAt);
    var now = new Date();
    var durationSec = isFinite(started.getTime()) ? Math.max(1, Math.min(86400, Math.round((now - started) / 1000))) : 0;
    var totalSets = entries.reduce(function (sum, entry) { return sum + entry.sets.length; }, 0);
    var totalVolume = entries.reduce(function (sum, entry) {
      return sum + entry.sets.reduce(function (inner, s) { return inner + s.weightKg * s.reps; }, 0);
    }, 0);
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
      var done = entry.sets.filter(function (s) { return s.done && s.reps > 0; });
      if (!done.length) return;
      var target = entry.targetSets || done.length;
      var top = done.length >= target && done.every(function (s) {
        return s.reps >= entry.repMax && s.rir >= entry.rir;
      });
      var best = S.maxWeight(done);
      if (top && best > 0) {
        progressions.push({
          name: entry.name,
          text: 'Increase to ' + S.formatWeight(best + S.incrementKg(entry.exerciseId)) + ' next session. All ' + done.length + ' working sets reached ' + entry.repMax + ' reps at RIR ' + entry.rir + '+.'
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
    S.save();
    if (FC.app) FC.app.navigate('logbook');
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
        confirmLabel: 'Save session',
        onConfirm: finalizeSession
      });
      return;
    }
    finalizeSession();
  }

  function showSummary(log, prs, progressions, durationSec) {
    var grouped = groupPrs(prs);
    var body = '<div class="session-summary-hero"><div class="big">' + log.totalSets + ' sets</div><div class="muted">logged · ' + esc(S.formatVolume(log.totalVolume)) + ' total volume</div></div>' +
      '<div class="summary-stats">' +
        '<div class="summary-stat"><div class="label">Total sets</div><div class="value">' + log.totalSets + '</div></div>' +
        '<div class="summary-stat"><div class="label">Total volume</div><div class="value">' + esc(S.formatVolume(log.totalVolume)) + '</div></div>' +
        '<div class="summary-stat"><div class="label">Duration</div><div class="value">' + esc(UI.fmtDuration(durationSec)) + '</div></div>' +
      '</div>' +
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
        '<button class="btn btn-primary" type="button" data-summary-logbook>Open logbook ' + icon('arrow') + '</button>',
      onMount: function (modal) {
        modal.querySelector('[data-summary-close]').addEventListener('click', function () { UI.closeModal(); });
        modal.querySelector('[data-summary-logbook]').addEventListener('click', function () {
          UI.closeModal();
          if (FC.app) FC.app.navigate('logbook');
        });
      }
    });
  }

  /* ------------------------------------------------------------------------
     Mount / unmount
     ------------------------------------------------------------------------ */
  function mounted() {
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
    mounted: mounted,
    unmount: unmount,
    updateLiveMetrics: updateLiveMetrics
  };
})();
