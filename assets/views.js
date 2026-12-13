/* FitCheck — landing, dashboard, program and progress views. */
(function () {
  'use strict';

  var FC = window.FC = window.FC || {};
  var D = FC.data;
  var S = FC.store;
  var UI = FC.ui = FC.ui || {};

  var esc = UI.esc;
  var icon = UI.icon;
  var fmtSets = UI.fmtSets;
  var fmtRest = UI.fmtRest;

  function demoVolumeRow(name, total, min, max) {
    var scale = 30;
    var fill = Math.min(100, total / scale * 100);
    var left = min / scale * 100;
    var width = (max - min) / scale * 100;
    return '<div class="vol-row">' +
      '<span class="vol-name">' + name + '</span>' +
      '<div class="vol-track"><span class="vol-zone" style="left:' + left + '%;width:' + width + '%"></span><span class="vol-fill" style="width:' + fill + '%"></span></div>' +
      '<span class="vol-value">' + total + ' <span>/ ' + max + '</span></span>' +
    '</div>';
  }

  function renderLanding() {
    return [
      '<section class="landing-hero">',
        '<div class="hero-copy">',
          '<span class="eyebrow">Science-based programming · local-first</span>',
          '<h1 class="hero-title">Train with a plan that can <em>prove itself.</em></h1>',
          '<p class="hero-lede">FitCheck turns weekly volume targets and double progression into a complete, editable training block. Every set is measured. Every number stays in your browser.</p>',
          '<div class="hero-actions">',
            '<button class="btn btn-primary btn-lg" type="button" data-action="new-program">Build my program ' + icon('arrow') + '</button>',
            '<button class="btn btn-outline btn-lg" type="button" data-action="scroll-how">How it works</button>',
          '</div>',
          '<div class="hero-meta">',
            '<span>' + icon('check') + 'Primary + secondary volume</span>',
            '<span>' + icon('check') + 'Double progression built in</span>',
            '<span>' + icon('check') + 'No account. No cloud.</span>',
          '</div>',
        '</div>',
        '<div class="telemetry-stack" aria-label="Preview of FitCheck telemetry">',
          '<div class="telemetry-card">',
            '<div class="telemetry-head">',
              '<span class="telemetry-label">Weekly stimulus</span>',
              '<span class="tag tag-accent">Target zone</span>',
            '</div>',
            '<div class="telemetry-value">10–22 <small>sets / muscle</small></div>',
            '<div class="mock-volume" style="margin-top:18px">',
              demoVolumeRow('Chest', 14, 10, 20),
              demoVolumeRow('Back', 18, 10, 22),
              demoVolumeRow('Quads', 16, 10, 20),
              demoVolumeRow('Shoulders', 10, 8, 20),
            '</div>',
          '</div>',
          '<div class="telemetry-card offset">',
            '<div class="telemetry-head">',
              '<span class="telemetry-label">Double progression</span>',
              '<span class="tag tag-good">Top of range</span>',
            '</div>',
            '<div class="telemetry-value">60 → 62.5 <small>kg next</small></div>',
            '<div class="demo-progress" style="margin-top:16px">',
              '<div class="demo-row"><span class="demo-set">SET 01</span><span class="demo-bar"><span style="width:58%"></span></span><span class="demo-status">8 reps</span></div>',
              '<div class="demo-row"><span class="demo-set">SET 02</span><span class="demo-bar"><span style="width:82%"></span></span><span class="demo-status">11 reps</span></div>',
              '<div class="demo-row"><span class="demo-set">SET 03</span><span class="demo-bar"><span style="width:100%"></span></span><span class="demo-status good">12 reps</span></div>',
            '</div>',
            '<svg class="sparkline" viewBox="0 0 320 62" preserveAspectRatio="none" aria-hidden="true">',
              '<line class="grid-line" x1="0" y1="16" x2="320" y2="16"></line>',
              '<line class="grid-line" x1="0" y1="31" x2="320" y2="31"></line>',
              '<line class="grid-line" x1="0" y1="46" x2="320" y2="46"></line>',
              '<polyline class="line" points="4,48 50,45 96,38 142,36 188,26 234,22 280,13 316,8"></polyline>',
              '<circle class="dot" cx="316" cy="8" r="3"></circle>',
            '</svg>',
            '<p class="help" style="margin-top:6px">All working sets reach 12 reps at 60 kg. FitCheck suggests +2.5 kg for the next session.</p>',
          '</div>',
        '</div>',
      '</section>',

      '<section class="feature-grid" aria-label="What FitCheck does">',
        '<article class="feature">',
          '<div class="feature-num">01 / Structure</div>',
          '<h3>A program, not a workout list.</h3>',
          '<p>Your days, equipment and experience become a balanced split with a reason behind every movement.</p>',
        '</article>',
        '<article class="feature">',
          '<div class="feature-num">02 / Progression</div>',
          '<h3>Double progression, automated.</h3>',
          '<p>Add reps inside the range. When every set reaches the top, FitCheck tells you exactly when to add load.</p>',
        '</article>',
        '<article class="feature">',
          '<div class="feature-num">03 / Privacy</div>',
          '<h3>Your data stays yours.</h3>',
          '<p>No backend, no account, no analytics. Everything lives in local storage and exports as plain JSON.</p>',
        '</article>',
      '</section>',

      '<section class="section" id="how-it-works">',
        '<div class="how-grid">',
          '<div>',
            '<span class="eyebrow">Operating sequence</span>',
            '<h2 class="section-title">Four decisions.<br>Then the work.</h2>',
            '<p class="section-sub">The setup takes about two minutes. The output is a full weekly routine you can edit movement by movement.</p>',
            '<div style="margin-top:22px"><button class="btn btn-primary" type="button" data-action="new-program">Build my program ' + icon('arrow') + '</button></div>',
          '</div>',
          '<div class="how-list">',
            '<div class="how-step"><span class="how-num">01</span><div><h3>Calibrate experience</h3><p>Beginner volume with foundational patterns, or a higher-volume hypertrophy bias with targeted isolations.</p></div></div>',
            '<div class="how-step"><span class="how-num">02</span><div><h3>Set availability & equipment</h3><p>Two to six training days. FitCheck recommends Full Body, Upper/Lower or Push/Pull/Legs and explains why it fits.</p></div></div>',
            '<div class="how-step"><span class="how-num">03</span><div><h3>Choose focus & theme</h3><p>Pick a goal, optionally bias a priority muscle, and see a simple protein and calorie starting point.</p></div></div>',
            '<div class="how-step"><span class="how-num">04</span><div><h3>Log, progress, export</h3><p>Log every set with a PREVIOUS reference, watch PRs and estimated 1RM, then export a JSON backup.</p></div></div>',
          '</div>',
        '</div>',
      '</section>',

      '<section class="quote-band">',
        '<blockquote>“The plan is a hypothesis. Your log is the evidence.”</blockquote>',
        '<div>',
          '<cite>FitCheck operating principle</cite>',
          '<div style="margin-top:14px"><button class="btn btn-outline" type="button" data-action="new-program">Generate my first block</button></div>',
        '</div>',
      '</section>'
    ].join('');
  }

  /* ------------------------------------------------------------------------
     Dashboard
     ------------------------------------------------------------------------ */
  function renderDashboard() {
    var state = S.get();
    var program = state.program;
    if (!program) return renderLanding();
    var volume = S.programVolume(program);
    var next = S.nextDay(program);
    var active = state.activeSession;
    var activeDay = null;
    if (active) {
      activeDay = program.days.filter(function (d) { return d.id === active.dayId; })[0] || null;
    }
    var week = S.weekDayCompletion(program);
    var weekLogs = S.thisWeekLogs();
    var prs = S.prSummary();
    var streak = S.sessionStreak();
    var nutrition = S.nutrition(state.profile);
    var isActive = !!active;
    var displayDay = isActive ? activeDay : next;
    var doneSets = isActive ? active.entries.reduce(function (sum, entry) {
      return sum + entry.sets.filter(function (set) { return set.done; }).length;
    }, 0) : 0;
    var activeTotal = isActive ? active.entries.reduce(function (sum, entry) { return sum + entry.sets.length; }, 0) : 0;
    var recent = S.sortedLogsDesc().slice(0, 3);

    var dayPreview = '';
    if (displayDay) {
      var previewExercises = displayDay.exercises.slice(0, 8);
      dayPreview = previewExercises.map(function (ex) {
        return '<div class="next-ex"><span class="dot"></span><span class="name">' + esc(ex.name) + '</span>' +
          '<span class="presc">' + ex.sets + ' × ' + ex.repMin + '–' + ex.repMax + ' · ' + esc(D.muscleName(ex.muscle)) + '</span></div>';
      }).join('');
      if (displayDay.exercises.length > previewExercises.length) {
        dayPreview += '<div class="next-ex"><span class="dot"></span><span class="name muted">+' + (displayDay.exercises.length - previewExercises.length) + ' more movements</span><span class="presc"></span></div>';
      }
    }

    var weekChips = week.map(function (row, index) {
      return '<button class="day-chip' + (row.done ? ' is-done' : '') + '" type="button" data-action="start-session" data-day="' + esc(row.day.id) + '" aria-label="Start ' + esc(row.day.name) + '">' +
        '<span class="dc-day">Day ' + (index + 1) + '</span>' +
        '<span class="dc-name">' + esc(row.day.name) + '</span>' +
        '<span class="dc-mark">' + (row.done ? icon('check', 'icon-sm') : '<span class="mono" style="font-size:.625rem">' + UI.daySets(row.day) + ' sets</span>') + '</span>' +
      '</button>';
    }).join('');

    var recentMarkup = recent.length ? recent.map(function (log) {
      return '<div class="recent-row">' +
        '<div><div class="recent-name">' + esc(log.dayName) + '</div><div class="recent-meta">' + esc(UI.fmtDate(log.date)) + '</div></div>' +
        '<div class="recent-stats">' + S.logSets(log) + ' sets<br>' + esc(S.formatVolume(S.logVolume(log))) + '</div>' +
      '</div>';
    }).join('') : '<p class="help" style="padding:4px 0">No sessions logged yet. The telemetry starts with your first set.</p>';

    var volumeRows = UI.miniVolumeMarkup(volume);

    return [
      '<div class="page-head">',
        '<div>',
          '<span class="eyebrow">Week ' + S.programWeek(program) + ' · ' + esc(program.splitName) + '</span>',
          '<h1 class="page-title">' + esc(program.name) + '</h1>',
          '<p class="page-sub">' + esc(UI.levelName(state.profile.level)) + ' · ' + esc(UI.goalName(state.profile.goal)) + ' · ' + esc(D.equipmentLabel(state.profile.equipment)) + ' · ' + program.days.length + ' training days</p>',
        '</div>',
        '<div class="page-actions">',
          '<button class="btn btn-outline" type="button" data-action="navigate" data-view="program">Program</button>',
          '<button class="btn btn-ghost" type="button" data-action="new-program">' + icon('plus', 'icon-sm') + ' New program</button>',
        '</div>',
      '</div>',

      '<div class="stat-strip">',
        '<div class="stat-cell"><div class="stat-label">Sessions this week</div><div class="stat-value">' + weekLogs.length + ' <small>/ ' + program.days.length + '</small></div></div>',
        '<div class="stat-cell"><div class="stat-label">Planned working sets</div><div class="stat-value">' + S.plannedSets(program) + ' <small>/ wk</small></div></div>',
        '<div class="stat-cell"><div class="stat-label">Estimated 1RM PRs</div><div class="stat-value">' + prs.length + ' <small>lifts</small></div></div>',
        '<div class="stat-cell"><div class="stat-label">Weekly streak</div><div class="stat-value">' + streak + ' <small>wk</small></div></div>',
      '</div>',

      '<div class="dash-grid" style="margin-top:18px">',
        '<div class="dash-main">',
          '<section class="next-card">',
            '<div class="next-card-inner">',
              '<div class="next-top">',
                '<div>',
                  '<span class="eyebrow">' + (isActive ? 'Session in progress' : 'Recommended next') + '</span>',
                  '<h2 class="next-day">' + esc(displayDay ? displayDay.name : 'Program complete') + '</h2>',
                  '<div class="next-meta">' +
                    (displayDay ? '<span class="pill">' + displayDay.exercises.length + ' exercises</span><span class="pill">' + UI.estimateMinutes(displayDay) + ' min</span><span class="pill">' + UI.daySets(displayDay) + ' sets</span>' : '') +
                  '</div>',
                '</div>',
                (isActive ? '<span class="tag tag-accent">' + doneSets + ' / ' + activeTotal + ' sets done</span>' : '<span class="tag">A / B rotation</span>'),
              '</div>',
              '<div class="next-ex-list">' + dayPreview + '</div>',
              '<div class="next-actions">',
                (isActive
                  ? '<button class="btn btn-primary" type="button" data-action="resume-session">Resume session ' + icon('arrow') + '</button>'
                  : (displayDay ? '<button class="btn btn-primary" type="button" data-action="start-session" data-day="' + esc(displayDay.id) + '">Start ' + esc(displayDay.name) + ' ' + icon('play') + '</button>' : '')),
                '<button class="btn btn-outline" type="button" data-action="navigate" data-view="program">Inspect routine</button>',
              '</div>',
            '</div>',
          '</section>',

          '<section class="card card-pad">',
            '<div class="card-head">',
              '<div><div class="card-kicker">This week</div><h2 class="card-title">Schedule</h2></div>',
              '<span class="tag">Mon–Sun</span>',
            '</div>',
            '<div class="week-strip">' + weekChips + '</div>',
            '<p class="help" style="margin-top:14px">Starting a day records a fresh session against that routine. Completed days this week are marked.</p>',
          '</section>',
        '</div>',

        '<aside class="dash-side">',
          '<section class="card card-pad">',
            '<div class="card-head">',
              '<div><div class="card-kicker">Volume audit</div><h2 class="card-title">Weekly sets</h2></div>',
              '<button class="icon-btn subtle" type="button" data-action="navigate" data-view="program" aria-label="Open full volume breakdown">' + icon('arrow') + '</button>',
            '</div>',
            '<div class="mini-volume">' + volumeRows + '</div>',
            '<div class="zone-key"><span><i class="z-low"></i>Low</span><span><i class="z-target"></i>Target</span><span><i class="z-high"></i>High</span></div>',
          '</section>',

          '<section class="card card-pad">',
            '<div class="card-head">',
              '<div><div class="card-kicker">Nutrition helper</div><h2 class="card-title">Daily targets</h2></div>',
              '<button class="icon-btn subtle" type="button" data-action="open-settings" aria-label="Adjust nutrition targets">' + icon('settings') + '</button>',
            '</div>',
            '<div class="nutrition-grid">',
              '<div class="nutrition-cell"><div class="stat-label">Calories</div><div class="num">' + nutrition.calories.toLocaleString('en-US') + '</div></div>',
              '<div class="nutrition-cell"><div class="stat-label">Protein</div><div class="num">' + nutrition.protein + ' g</div></div>',
              '<div class="nutrition-cell"><div class="stat-label">Fat</div><div class="num">' + nutrition.fat + ' g</div></div>',
              '<div class="nutrition-cell"><div class="stat-label">Carbs</div><div class="num">' + nutrition.carbs + ' g</div></div>',
            '</div>',
            '<p class="help" style="margin-top:11px">Starting estimate at ' + S.formatWeight(state.profile.bodyweightKg) + ' · Mifflin-St Jeor · protein ' + nutrition.proteinLb.toFixed(2) + ' g/lb · activity ' + nutrition.activity.toFixed(3).replace(/0+$/, '').replace(/\.$/, '') + '×. Not medical advice.</p>',
          '</section>',

          '<section class="card card-pad">',
            '<div class="card-head">',
              '<div><div class="card-kicker">Telemetry</div><h2 class="card-title">Recent sessions</h2></div>',
              '<button class="btn btn-ghost btn-sm" type="button" data-action="navigate" data-view="logbook">All</button>',
            '</div>',
            '<div class="recent-list">' + recentMarkup + '</div>',
          '</section>',
        '</aside>',
      '</div>'
    ].join('');
  }

  /* ------------------------------------------------------------------------
     Program
     ------------------------------------------------------------------------ */
  function renderProgram() {
    var state = S.get();
    var program = state.program;
    if (!program) return renderLanding();
    var volume = S.programVolume(program);
    var next = S.nextDay(program);

    var dayCards = program.days.map(function (day, dayIndex) {
      var exerciseRows = day.exercises.map(function (ex, exIndex) {
        var primary = D.muscleName(ex.muscle);
        return '<div class="ex-row">' +
          '<span class="ex-index">' + String(exIndex + 1).padStart(2, '0') + '</span>' +
          '<div>' +
            '<div class="ex-name">' + esc(ex.name) + '</div>' +
            '<div class="ex-tags"><span class="tag">' + esc(primary) + '</span>' + (ex.priority ? '<span class="tag tag-accent">Priority</span>' : '') + '</div>' +
          '</div>' +
          '<div class="ex-presc">' +
            '<span><span class="num">' + ex.sets + ' × ' + ex.repMin + '–' + ex.repMax + '</span> · RIR ' + ex.rir + '</span>' +
            '<span class="rest">rest ' + fmtRest(ex.rest) + '</span>' +
          '</div>' +
          '<div class="ex-actions">' +
            '<button class="icon-btn square subtle" type="button" data-action="edit-exercise" data-day="' + esc(day.id) + '" data-ex="' + esc(ex.id) + '" aria-label="Edit ' + esc(ex.name) + '">' + icon('edit', 'icon-sm') + '</button>' +
            '<button class="icon-btn square subtle" type="button" data-action="swap-exercise" data-day="' + esc(day.id) + '" data-ex="' + esc(ex.id) + '" aria-label="Swap ' + esc(ex.name) + ' for a similar movement">' + icon('swap', 'icon-sm') + '</button>' +
            '<button class="icon-btn square subtle danger" type="button" data-action="remove-exercise" data-day="' + esc(day.id) + '" data-ex="' + esc(ex.id) + '" aria-label="Remove ' + esc(ex.name) + '">' + icon('trash', 'icon-sm') + '</button>' +
          '</div>' +
        '</div>';
      }).join('');

      return '<article class="day-card">' +
        '<div class="day-head">' +
          '<span class="day-index">D' + (dayIndex + 1) + '</span>' +
          '<div class="day-title-wrap">' +
            '<h2 class="day-title">' + esc(day.name) + '</h2>' +
            '<div class="day-meta"><span>' + esc(day.focus || '') + '</span><span>·</span><span>' + day.exercises.length + ' exercises</span></div>' +
          '</div>' +
          '<div class="day-actions">' +
            '<button class="icon-btn square subtle" type="button" data-action="rename-day" data-day="' + esc(day.id) + '" aria-label="Rename ' + esc(day.name) + '">' + icon('edit', 'icon-sm') + '</button>' +
            '<button class="btn btn-outline btn-sm" type="button" data-action="start-session" data-day="' + esc(day.id) + '">' + icon('play', 'icon-sm') + '<span>Start</span></button>' +
          '</div>' +
        '</div>' +
        exerciseRows +
        '<div class="add-ex"><button class="btn btn-ghost btn-sm" type="button" data-action="add-exercise" data-day="' + esc(day.id) + '">' + icon('plus', 'icon-sm') + ' Add exercise</button></div>' +
        '<div class="day-foot"><span>' + UI.daySets(day) + ' working sets</span><span>≈ ' + UI.estimateMinutes(day) + ' min</span></div>' +
      '</article>';
    }).join('');

    return [
      '<div class="page-head">',
        '<div>',
          '<span class="eyebrow">' + esc(program.splitName) + ' · ' + program.days.length + ' days</span>',
          '<h1 class="page-title">Program</h1>',
          '<p class="page-sub">' + esc(UI.levelName(state.profile.level)) + ' · ' + esc(UI.goalName(state.profile.goal)) + ' · ' + esc(D.equipmentLabel(state.profile.equipment)) + '. Every prescription is editable.</p>',
        '</div>',
        '<div class="page-actions">',
          (next ? '<button class="btn btn-primary" type="button" data-action="start-session" data-day="' + esc(next.id) + '">' + icon('play', 'icon-sm') + ' Start ' + esc(next.name) + '</button>' : ''),
          '<button class="btn btn-outline" type="button" data-action="new-program">' + icon('plus', 'icon-sm') + ' New program</button>',
        '</div>',
      '</div>',

      '<div class="program-grid">',
        '<div class="program-days">' + dayCards + '</div>',
        '<aside class="card card-pad volume-panel">',
          '<div class="card-kicker">Weekly stimulus</div>',
          '<div class="volume-total"><div><h2 class="card-title">Muscle volume</h2><p class="help" style="margin-top:2px">Working sets per week</p></div><span class="num">' + S.plannedSets(program) + '</span></div>',
          '<div class="volume-rows">' + UI.volumeMarkup(volume) + '</div>',
          '<div class="zone-key"><span><i class="z-low"></i>Low</span><span><i class="z-target"></i>Target</span><span><i class="z-high"></i>High</span></div>',
          '<p class="volume-note">Primary sets count as 1. Secondary stimulus counts as 0.5. The highlighted band is the target hypertrophy range for each muscle.</p>',
        '</aside>',
      '</div>'
    ].join('');
  }

  /* ------------------------------------------------------------------------
     Logbook
     ------------------------------------------------------------------------ */
  function renderLogbook() {
    var state = S.get();
    var logs = S.sortedLogsDesc();
    var units = state.settings.units;
    var prs = S.computePRs();
    var total = S.totalVolume();
    var totalDisplay = units === 'lb' ? total * 2.2046226218 : total;
    var next = S.nextDay(state.program);

    function volumeOf(log) {
      return log.totalVolume != null ? log.totalVolume : S.logVolume(log);
    }

    function setsOf(log) {
      return log.totalSets != null ? log.totalSets : S.logSets(log);
    }

    var entries = logs.length ? logs.map(function (log) {
      var logPrCount = (log.prs || []).length;
      var exerciseMarkup = log.entries.map(function (entry) {
        var rows = entry.sets.map(function (set, index) {
          return '<tr>' +
            '<td class="num">' + (index + 1) + '</td>' +
            '<td class="num">' + (set.weightKg > 0 ? esc(S.formatWeight(set.weightKg, units)) : 'BW') + '</td>' +
            '<td class="num">' + set.reps + '</td>' +
            '<td class="num">' + set.rir + '</td>' +
          '</tr>';
        }).join('');
        var entryPrs = entry.prs || [];
        return '<div class="logbook-ex">' +
          '<div class="logbook-ex-head">' +
            '<div><div class="pr-name">' + esc(entry.name) + '</div><div class="pr-sub">' + esc(D.muscleName(entry.muscle)) + ' · ' + entry.sets.length + ' sets</div></div>' +
            (entryPrs.length ? '<span class="pr-badge">🏆 ' + entryPrs.length + ' PR' + (entryPrs.length > 1 ? 's' : '') + '</span>' : '') +
          '</div>' +
          '<div class="table-scroll"><table class="data-table logbook-table"><thead><tr><th>Set</th><th>Weight</th><th>Reps</th><th>RIR</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
          (entryPrs.length ? '<div class="logbook-prs">' + entryPrs.map(function (pr) {
            return '<span class="tag tag-good">' + esc(pr.label) + '</span>';
          }).join('') + '</div>' : '') +
        '</div>';
      }).join('');

      var started = new Date(log.startedAt);
      var startedLabel = isFinite(started.getTime())
        ? started.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
        : '—';

      return '<details class="logbook-entry">' +
        '<summary class="logbook-summary">' +
          '<span class="logbook-date">' + esc(UI.fmtDate(log.date)) + '</span>' +
          '<span class="logbook-day">' + esc(log.dayName) + '</span>' +
          '<span class="logbook-meta">' + setsOf(log) + ' sets · ' + esc(S.formatVolume(volumeOf(log))) + (log.durationSec ? ' · ' + esc(UI.fmtDuration(log.durationSec)) : '') + (logPrCount ? ' · <span class="pr-inline">🏆 ' + logPrCount + ' PR' + (logPrCount > 1 ? 's' : '') + '</span>' : '') + '</span>' +
          '<span class="logbook-caret" aria-hidden="true">' + icon('right', 'icon-sm') + '</span>' +
        '</summary>' +
        '<div class="logbook-body">' +
          '<div class="logbook-toolbar">' +
            '<span class="help">Started ' + esc(startedLabel) + ' · ' + esc(S.formatVolume(volumeOf(log))) + ' total volume</span>' +
            '<button class="btn btn-ghost btn-sm" type="button" data-action="delete-log" data-log="' + esc(log.id) + '">' + icon('trash', 'icon-sm') + ' Delete session</button>' +
          '</div>' +
          exerciseMarkup +
        '</div>' +
      '</details>';
    }).join('') : '<div class="empty-state"><strong>The logbook is empty.</strong><br>Complete a session and every set, PR and volume total will land here.</div>';

    return [
      '<div class="page-head">',
        '<div>',
          '<span class="eyebrow">Timestamped training archive</span>',
          '<h1 class="page-title">Logbook</h1>',
          '<p class="page-sub">Every completed session, newest first. Expand a day to inspect each set, see the PRs it produced, or remove an accidental entry.</p>',
        '</div>',
        '<div class="page-actions">',
          (next ? '<button class="btn btn-primary" type="button" data-action="start-session" data-day="' + esc(next.id) + '">' + icon('play', 'icon-sm') + ' Start ' + esc(next.name) + '</button>' : ''),
          '<button class="btn btn-outline" type="button" data-action="export-data">' + icon('download', 'icon-sm') + ' Export</button>',
          '<button class="btn btn-ghost" type="button" data-action="import-data">' + icon('upload', 'icon-sm') + ' Import</button>',
        '</div>',
      '</div>',

      '<div class="stat-strip">',
        '<div class="stat-cell"><div class="stat-label">Sessions archived</div><div class="stat-value">' + logs.length + '</div></div>',
        '<div class="stat-cell"><div class="stat-label">Working sets</div><div class="stat-value">' + S.totalSets() + '</div></div>',
        '<div class="stat-cell"><div class="stat-label">Volume lifted</div><div class="stat-value">' + UI.compactNumber(totalDisplay) + ' <small>' + (units === 'lb' ? 'lb' : 'kg') + '</small></div></div>',
        '<div class="stat-cell"><div class="stat-label">Estimated 1RM PRs</div><div class="stat-value">' + prs.filter(function (p) { return p.bestE1rm > 0; }).length + ' <small>lifts</small></div></div>',
      '</div>',

      '<section class="card card-pad logbook-card" style="margin-top:18px">',
        '<div class="card-head">',
          '<div><div class="card-kicker">Chronological archive</div><h2 class="card-title">Completed sessions</h2></div>',
          '<span class="tag">Newest first</span>',
        '</div>',
        '<div class="logbook-list">' + entries + '</div>',
      '</section>'
    ].join('');
  }

  /* ------------------------------------------------------------------------
     Progress
     ------------------------------------------------------------------------ */
  function renderProgress() {
    var state = S.get();
    var logs = S.sortedLogsDesc();
    var prs = S.computePRs();
    var series = S.weeklySeries(8);
    var units = state.settings.units;
    var total = S.totalVolume();
    var totalDisplay = units === 'lb' ? total * 2.2046226218 : total;

    var prRows = prs.length ? prs.map(function (pr) {
      var top = pr.bestSet ? S.formatWeight(pr.bestSet.weightKg) + ' × ' + pr.bestSet.reps : '—';
      var trend = pr.trend == null ? '<span class="muted">—</span>' :
        '<span class="tag ' + (pr.trend > 0 ? 'tag-good' : pr.trend < 0 ? 'tag-warn' : '') + '">' + (pr.trend > 0 ? '+' : '') + pr.trend + '%</span>';
      return '<tr>' +
        '<td><div class="pr-name">' + esc(pr.name) + '</div><div class="pr-sub">' + top + ' · ' + esc(UI.fmtDateShort(pr.date || state.createdAt)) + '</div></td>' +
        '<td class="num">' + (pr.bestE1rm > 0 ? esc(S.formatWeight(pr.bestE1rm)) : '<span class="muted">BW</span>') + '</td>' +
        '<td>' + trend + '</td>' +
      '</tr>';
    }).join('') : '<tr><td colspan="3"><div class="pr-empty muted">No PRs yet. Complete a session and the estimated 1RM table appears here.</div></td></tr>';

    var historyRows = logs.length ? logs.map(function (log) {
      return '<div class="history-row">' +
        '<div><div class="history-date">' + esc(UI.fmtDate(log.date)) + '</div><div class="history-title">' + esc(log.dayName) + '</div></div>' +
        '<div class="history-metrics">' + S.logSets(log) + ' sets<br>' + esc(S.formatVolume(S.logVolume(log))) + (log.durationSec ? '<br>' + UI.fmtDuration(log.durationSec) : '') + '</div>' +
        '<button class="icon-btn square subtle" type="button" data-action="view-log" data-log="' + esc(log.id) + '" aria-label="View ' + esc(log.dayName) + ' session details">' + icon('arrow') + '</button>' +
      '</div>';
    }).join('') : '<div class="empty-state" style="margin-top:4px"><strong>No sessions yet.</strong><br>Start today\'s workout from the dashboard. History, volume and PRs will collect here.</div>';

    var sessions = logs.length;
    var currentWeek = series[series.length - 1];
    var chartTotal = series.reduce(function (sum, week) { return sum + week.volume; }, 0);
    var chartUnit = units === 'lb' ? 'lb' : 'kg';
    var displayChartTotal = units === 'lb' ? chartTotal * 2.2046226218 : chartTotal;

    return [
      '<div class="page-head">',
        '<div>',
          '<span class="eyebrow">Telemetry archive</span>',
          '<h1 class="page-title">Progress</h1>',
          '<p class="page-sub">Personal records, estimated 1RM, session history and a portable JSON backup. Estimates use the Epley formula from your best logged set.</p>',
        '</div>',
        '<div class="page-actions">',
          '<button class="btn btn-outline" type="button" data-action="export-data">' + icon('download', 'icon-sm') + ' Export</button>',
          '<button class="btn btn-ghost" type="button" data-action="import-data">' + icon('upload', 'icon-sm') + ' Import</button>',
        '</div>',
      '</div>',

      '<div class="stat-strip">',
        '<div class="stat-cell"><div class="stat-label">Sessions logged</div><div class="stat-value">' + sessions + '</div></div>',
        '<div class="stat-cell"><div class="stat-label">Working sets</div><div class="stat-value">' + S.totalSets() + '</div></div>',
        '<div class="stat-cell"><div class="stat-label">Volume lifted</div><div class="stat-value">' + UI.compactNumber(totalDisplay) + ' <small>' + chartUnit + '</small></div></div>',
        '<div class="stat-cell"><div class="stat-label">Estimated 1RM PRs</div><div class="stat-value">' + prs.filter(function (p) { return p.bestE1rm > 0; }).length + ' <small>lifts</small></div></div>',
      '</div>',

      '<div class="progress-grid" style="margin-top:18px">',
        '<div class="stack">',
          '<section class="card card-pad chart-card">',
            '<div class="card-head">',
              '<div><div class="card-kicker">8-week trace</div><h2 class="card-title">Weekly volume</h2><p class="help" style="margin-top:2px">' + (currentWeek ? currentWeek.sessions : 0) + ' sessions this week · ' + esc(S.formatVolume(currentWeek ? currentWeek.volume : 0)) + '</p></div>',
              '<span class="tag">' + UI.compactNumber(displayChartTotal) + ' ' + chartUnit + ' total</span>',
            '</div>',
            UI.chartMarkup(series),
            (logs.length ? '' : '<p class="help" style="margin-top:8px">The trace fills in as you complete sessions.</p>'),
          '</section>',

          '<section class="card card-pad">',
            '<div class="card-head">',
              '<div><div class="card-kicker">Archive</div><h2 class="card-title">Session history</h2></div>',
              '<span class="tag">' + sessions + ' total</span>',
            '</div>',
            '<div class="history-list">' + historyRows + '</div>',
          '</section>',
        '</div>',

        '<div class="stack">',
          '<section class="card card-pad">',
            '<div class="card-head">',
              '<div><div class="card-kicker">Strength</div><h2 class="card-title">Personal records</h2></div>',
              '<span class="tag">e1RM</span>',
            '</div>',
            '<div class="table-scroll">',
              '<table class="data-table">',
                '<thead><tr><th>Exercise</th><th>Best e1RM</th><th>Trend</th></tr></thead>',
                '<tbody>' + prRows + '</tbody>',
              '</table>',
            '</div>',
            '<p class="help" style="margin-top:12px">Trend compares your latest session against the one before it, not the all-time PR.</p>',
          '</section>',

          '<section class="card card-pad">',
            '<div class="card-head">',
              '<div><div class="card-kicker">Portability</div><h2 class="card-title">Backup & restore</h2></div>',
              '<span class="tag ' + (logs.length ? 'tag-good' : '') + '">' + (logs.length ? 'Local only' : 'Empty') + '</span>',
            '</div>',
            '<p class="help" style="margin-bottom:14px">Export a JSON file containing your program, profile, settings and complete session history. Import it on any browser to restore.</p>',
            '<div class="backup-actions">',
              '<button class="btn btn-outline" type="button" data-action="export-data">' + icon('download', 'icon-sm') + ' Export JSON</button>',
              '<button class="btn btn-ghost" type="button" data-action="import-data">' + icon('upload', 'icon-sm') + ' Import JSON</button>',
            '</div>',
            '<p class="help" style="margin-top:12px">Browser storage can be cleared without warning. Keep a recent backup outside this browser.</p>',
          '</section>',
        '</div>',
      '</div>'
    ].join('');
  }

  UI.renderLanding = renderLanding;
  UI.renderDashboard = renderDashboard;
  UI.renderProgram = renderProgram;
  UI.renderLogbook = renderLogbook;
  UI.renderProgress = renderProgress;
})();
