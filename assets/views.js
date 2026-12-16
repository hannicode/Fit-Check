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
            '<button class="btn btn-primary btn-lg" type="button" data-action="new-program">' + icon('plus') + ' Build your first program</button>',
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
      return sum + entry.sets.filter(function (set) { return set.done && !set.warmup; }).length;
    }, 0) : 0;
    var activeTotal = isActive ? active.entries.reduce(function (sum, entry) {
      return sum + entry.sets.filter(function (set) { return !set.warmup; }).length;
    }, 0) : 0;
    var recent = S.sortedLogsDesc().slice(0, 3);

    var weekMuscles = S.weeklyMuscleVolume();
    var weekWorkingSets = weekLogs.reduce(function (sum, log) { return sum + S.logSets(log); }, 0);
    var weekVolumeRows = UI.weekVolumeMarkup(weekMuscles);
    var deload = S.isDeload();
    var deloadWeeks = S.consecutiveTrainingWeeks();
    var deloadSuggestion = !deload && deloadWeeks >= 5;

    var dayPreview = '';
    if (displayDay) {
      var previewExercises = displayDay.exercises.slice(0, 8);
      dayPreview = previewExercises.map(function (ex) {
        var previewSets = deload ? S.deloadSets(ex.sets) : ex.sets;
        return '<div class="next-ex"><span class="dot"></span><span class="name">' + esc(ex.name) + '</span>' +
          '<span class="presc">' + previewSets + ' × ' + ex.repMin + '–' + ex.repMax + ' · ' + esc(D.muscleName(ex.muscle)) + '</span></div>';
      }).join('');
      if (displayDay.exercises.length > previewExercises.length) {
        dayPreview += '<div class="next-ex"><span class="dot"></span><span class="name muted">+' + (displayDay.exercises.length - previewExercises.length) + ' more movements</span><span class="presc"></span></div>';
      }
    }

    var weekChips = week.map(function (row, index) {
      return '<button class="day-chip' + (row.done ? ' is-done' : '') + '" type="button" data-action="start-session" data-day="' + esc(row.day.id) + '" aria-label="Start ' + esc(row.day.name) + '">' +
        '<span class="dc-day">Day ' + (index + 1) + '</span>' +
        '<span class="dc-name">' + esc(row.day.name) + '</span>' +
        '<span class="dc-mark">' + (row.done ? icon('check', 'icon-sm') : '<span class="mono" style="font-size:.625rem">' + UI.daySets(row.day, deload) + ' sets</span>') + '</span>' +
      '</button>';
    }).join('');

    var recentMarkup = recent.length ? recent.map(function (log) {
      return '<div class="recent-row">' +
        '<div><div class="recent-name">' + esc(log.dayName) + '</div><div class="recent-meta">' + esc(UI.fmtDate(log.date)) + '</div></div>' +
        '<div class="recent-stats">' + S.logSets(log) + ' working sets<br>' + esc(S.formatVolume(S.logVolume(log))) + '</div>' +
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
        '<div class="page-actions dash-page-actions">',
          '<div class="deload-control">',
            (deloadSuggestion ? '<span class="deload-hint is-suggest" title="Five or more consecutive logged training weeks">' + deloadWeeks + ' wk streak · deload?</span>' : ''),
            '<button class="deload-pill' + (deload ? ' is-active' : '') + '" type="button" data-action="toggle-deload" aria-pressed="' + (deload ? 'true' : 'false') + '" title="' + (deload ? 'Deload week is on: recommended sets are reduced by about 30% and loads by about 10%.' : 'Turn on a deload week: about 30% fewer working sets and about 10% lighter loads. Baselines stay intact.') + '">' +
              '<span class="deload-dot" aria-hidden="true"></span><span>Deload Week</span>' +
            '</button>',
            (deload ? '<span class="deload-hint is-on">−30% sets · −10% load</span>' : ''),
            '<span class="deload-hint deload-hint-mobile">−30% sets · −10% load</span>',
          '</div>',
        '</div>',
      '</div>',

      '<div class="stat-strip">',
        '<div class="stat-cell"><div class="stat-label">Sessions this week</div><div class="stat-value">' + weekLogs.length + ' <small>/ ' + program.days.length + '</small></div></div>',
        '<div class="stat-cell"><div class="stat-label">Planned working sets' + (deload ? ' · deload' : '') + '</div><div class="stat-value">' + S.plannedSets(program, deload) + ' <small>/ wk</small></div></div>',
        '<div class="stat-cell"><div class="stat-label">Estimated 1RM PRs</div><div class="stat-value">' + prs.length + ' <small>lifts</small></div></div>',
        '<div class="stat-cell"><div class="stat-label">Weekly streak</div><div class="stat-value">' + streak + ' <small>wk</small></div></div>',
      '</div>',

      '<details class="week-volume-strip" open>',
        '<summary class="week-volume-summary">',
          '<span class="week-vol-title">' + icon('chart', 'icon-sm') + ' This week\'s completed volume</span>',
          '<span class="week-vol-total mono">' + UI.fmtSets(weekWorkingSets) + ' working sets</span>',
          '<span class="week-vol-hint">' + (weekLogs.length ? weekLogs.length + ' session' + (weekLogs.length === 1 ? '' : 's') : 'No sessions yet') + '</span>',
          '<span class="logbook-caret" aria-hidden="true">' + icon('right', 'icon-sm') + '</span>',
        '</summary>',
        '<div class="week-volume-body">',
          (weekWorkingSets > 0
            ? '<div class="week-volume-grid">' + weekVolumeRows + '</div>' +
              '<div class="zone-key"><span><i class="z-low"></i>Below target</span><span><i class="z-target"></i>In range</span><span><i class="z-high"></i>Above range</span></div>'
            : '<p class="help" style="margin:4px 0 0">Complete a session and every working set lands here, grouped by muscle. Warm-ups do not count.</p>'),
        '</div>',
      '</details>',

      '<div class="dash-grid" style="margin-top:18px">',
        '<div class="dash-main">',
          '<section class="next-card">',
            '<div class="next-card-inner">',
              '<div class="next-top">',
                '<div>',
                  '<span class="eyebrow">' + (isActive ? 'Session in progress' : 'Recommended next') + '</span>',
                  '<h2 class="next-day">' + esc(displayDay ? displayDay.name : 'Program complete') + '</h2>',
                  '<div class="next-meta">' +
                    (displayDay ? '<span class="pill">' + displayDay.exercises.length + ' exercises</span><span class="pill">' + UI.estimateMinutes(displayDay, deload) + ' min</span><span class="pill">' + UI.daySets(displayDay, deload) + ' sets</span>' : '') +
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
    var deload = S.isDeload();

    var dayCards = program.days.map(function (day, dayIndex) {
      var rowMarkup = day.exercises.map(function (ex, exIndex) {
        var primary = D.muscleName(ex.muscle);
        var displaySets = deload ? S.deloadSets(ex.sets) : ex.sets;
        return '<div class="ex-row"' + (deload ? ' title="Deload week recommends ' + displaySets + ' working sets (baseline ' + ex.sets + ')"' : '') + '>' +
          '<span class="ex-index">' + String(exIndex + 1).padStart(2, '0') + '</span>' +
          '<div>' +
            '<div class="ex-name">' + esc(ex.name) + '</div>' +
            '<div class="ex-tags"><span class="tag">' + esc(primary) + '</span>' + (ex.priority ? '<span class="tag tag-accent">Priority</span>' : '') + (deload ? '<span class="tag tag-accent">Deload</span>' : '') + '</div>' +
          '</div>' +
          '<div class="ex-presc">' +
            '<span><span class="num">' + displaySets + ' × ' + ex.repMin + '–' + ex.repMax + '</span> · RIR ' + ex.rir + '</span>' +
            '<span class="rest">rest ' + fmtRest(ex.rest) + '</span>' +
          '</div>' +
          '<div class="ex-actions">' +
            '<button class="icon-btn square subtle" type="button" data-action="edit-exercise" data-day="' + esc(day.id) + '" data-ex="' + esc(ex.id) + '" aria-label="Edit ' + esc(ex.name) + '">' + icon('edit', 'icon-sm') + '</button>' +
            '<button class="icon-btn square subtle" type="button" data-action="swap-exercise" data-day="' + esc(day.id) + '" data-ex="' + esc(ex.id) + '" aria-label="Swap ' + esc(ex.name) + ' for a similar movement">' + icon('swap', 'icon-sm') + '</button>' +
            '<button class="icon-btn square subtle danger" type="button" data-action="remove-exercise" data-day="' + esc(day.id) + '" data-ex="' + esc(ex.id) + '" aria-label="Remove ' + esc(ex.name) + '">' + icon('trash', 'icon-sm') + '</button>' +
          '</div>' +
        '</div>';
      });

      var linkMarkup = day.exercises.map(function (ex, exIndex) {
        var following = day.exercises[exIndex + 1];
        if (!following) return '';
        var linked = !!ex.supersetNext;
        var verb = linked ? 'Unlink ' : 'Link ';
        return '<div class="superset-linkbar' + (linked ? ' is-linked' : '') + '">' +
          '<button class="superset-btn" type="button" data-action="toggle-superset" data-day="' + esc(day.id) + '" data-ex="' + esc(ex.id) + '" aria-pressed="' + (linked ? 'true' : 'false') + '" aria-label="' + verb + esc(ex.name) + ' and ' + esc(following.name) + ' as a superset" title="' + verb + 'superset">' +
            icon('link', 'icon-sm') + '<span class="superset-btn-label">' + (linked ? 'Linked' : 'Superset') + '</span>' +
          '</button>' +
        '</div>';
      });

      var groups = S.supersetRanges(day.exercises);
      var exerciseRows = groups.map(function (group, groupIndex) {
        var inner = '';
        for (var i = group.start; i <= group.end; i += 1) {
          inner += rowMarkup[i];
          if (i < group.end) inner += linkMarkup[i];
        }
        if (group.end > group.start) inner = '<div class="superset-group program-superset">' + inner + '</div>';
        if (groupIndex < groups.length - 1) inner += linkMarkup[group.end];
        return inner;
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
        '<div class="day-foot"><span>' + UI.daySets(day, deload) + ' working sets</span><span>≈ ' + UI.estimateMinutes(day, deload) + ' min</span></div>' +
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
          (deload ? '<span class="deload-hint is-on">Deload week active</span>' : ''),
          (next ? '<button class="btn btn-primary" type="button" data-action="start-session" data-day="' + esc(next.id) + '">' + icon('play', 'icon-sm') + ' Start ' + esc(next.name) + '</button>' : ''),
          '<button class="btn btn-outline" type="button" data-action="new-program">' + icon('plus', 'icon-sm') + ' New program</button>',
          '<button class="btn btn-ghost" type="button" data-action="delete-program">' + icon('trash', 'icon-sm') + ' Delete program</button>',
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
          (deload ? '<p class="volume-note deload-note">Deload week is on: recommended working sets are trimmed by about 30%. This audit still reflects your editable baseline program.</p>' : ''),
        '</aside>',
      '</div>'
    ].join('');
  }

  /* ------------------------------------------------------------------------
     Logbook
     ------------------------------------------------------------------------ */
  function formatAxisValue(n) {
    var rounded = Math.round(n * 10) / 10;
    return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  }

  function lineChartMarkup(points, options) {
    var opts = options || {};
    var width = opts.width || 640;
    var height = opts.height || 220;
    var pad = { left: 46, right: 16, top: 16, bottom: 30 };
    if (!points.length) {
      return '<div class="chart-empty">' + esc(opts.empty || 'No data points yet.') + '</div>';
    }

    var values = points.map(function (p) { return p.value; });
    var min = Math.min.apply(null, values);
    var max = Math.max.apply(null, values);
    if (max - min < (opts.minRange || 1)) {
      var mid = (max + min) / 2;
      min = mid - (opts.minRange || 1) / 2;
      max = mid + (opts.minRange || 1) / 2;
    } else {
      var margin = (max - min) * 0.16;
      min -= margin;
      max += margin;
    }
    if (min < 0) min = 0;

    var innerW = width - pad.left - pad.right;
    var innerH = height - pad.top - pad.bottom;
    var span = max - min || 1;

    function xAt(i) {
      return points.length === 1 ? pad.left + innerW / 2 : pad.left + (i / (points.length - 1)) * innerW;
    }
    function yAt(value) {
      return pad.top + (1 - (value - min) / span) * innerH;
    }

    var grid = '';
    var ticks = 3;
    for (var i = 0; i <= ticks; i += 1) {
      var val = min + span * (i / ticks);
      var y = yAt(val);
      grid += '<line class="chart-grid-line" x1="' + pad.left + '" y1="' + y.toFixed(1) + '" x2="' + (width - pad.right) + '" y2="' + y.toFixed(1) + '"></line>' +
        '<text class="chart-axis-label" x="' + (pad.left - 8) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end">' + formatAxisValue(val) + '</text>';
    }

    var coords = points.map(function (p, index) { return { x: xAt(index), y: yAt(p.value) }; });
    var linePath = coords.map(function (c, index) { return (index ? 'L' : 'M') + c.x.toFixed(1) + ' ' + c.y.toFixed(1); }).join(' ');
    var areaPath = linePath + ' L' + coords[coords.length - 1].x.toFixed(1) + ' ' + (height - pad.bottom) + ' L' + coords[0].x.toFixed(1) + ' ' + (height - pad.bottom) + ' Z';

    var dots = points.map(function (p, index) {
      var c = coords[index];
      return '<circle class="chart-dot" cx="' + c.x.toFixed(1) + '" cy="' + c.y.toFixed(1) + '" r="3.5">' +
        '<title>' + esc((p.label || '') + ': ' + (p.display || formatAxisValue(p.value)) + ' ' + (opts.unit || '')) + '</title></circle>';
    }).join('');

    var xLabels = '';
    if (points.length === 1) {
      xLabels = '<text class="chart-axis-label" x="' + (pad.left + innerW / 2).toFixed(1) + '" y="' + (height - 8) + '" text-anchor="middle">' + esc(points[0].axisLabel || points[0].label || '') + '</text>';
    } else {
      var labelIndexes = points.length === 2 ? [0, 1] : [0, Math.floor((points.length - 1) / 2), points.length - 1];
      labelIndexes.forEach(function (idx, position) {
        var anchor = position === 0 ? 'start' : position === labelIndexes.length - 1 ? 'end' : 'middle';
        var x = coords[idx].x;
        if (position === 0) x = pad.left;
        if (position === labelIndexes.length - 1) x = width - pad.right;
        xLabels += '<text class="chart-axis-label" x="' + x.toFixed(1) + '" y="' + (height - 8) + '" text-anchor="' + anchor + '">' + esc(points[idx].axisLabel || points[idx].label || '') + '</text>';
      });
    }

    return '<svg class="line-chart" viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="' + esc(opts.ariaLabel || 'Line chart') + '">' +
      '<defs><linearGradient id="' + esc(opts.gradientId || 'chart-fill') + '" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0%" stop-color="var(--accent)" stop-opacity="0.22"></stop>' +
        '<stop offset="100%" stop-color="var(--accent)" stop-opacity="0"></stop>' +
      '</linearGradient></defs>' +
      grid +
      '<path class="chart-area" d="' + areaPath + '" fill="url(#' + esc(opts.gradientId || 'chart-fill') + ')"></path>' +
      '<path class="chart-line" d="' + linePath + '"></path>' +
      dots +
      xLabels +
    '</svg>';
  }

  function renderLogbook() {
    var state = S.get();
    var logs = S.sortedLogsDesc();
    var units = state.settings.units;
    var unitLabel = units === 'lb' ? 'lb' : 'kg';

    var bwSeries = S.bodyweightSeries();
    var latestBw = S.latestBodyweight();
    var previousBw = bwSeries.length > 1 ? bwSeries[bwSeries.length - 2] : null;
    var bwPoints = bwSeries.map(function (item) {
      var value = S.toDisplayWeight(item.kg, units);
      return {
        value: value,
        label: UI.fmtDateShort(item.date),
        axisLabel: UI.fmtDateShort(item.date),
        display: formatAxisValue(value)
      };
    });
    var bwDelta = latestBw && previousBw ? latestBw.kg - previousBw.kg : null;
    var todayKey = S.dateKey(new Date());

    function volumeOf(log) {
      return log.totalVolume != null ? log.totalVolume : S.logVolume(log);
    }

    function setsOf(log) {
      return log.totalSets != null ? log.totalSets : S.logSets(log);
    }

    var dayNames = [];
    logs.forEach(function (log) {
      if (dayNames.indexOf(log.dayName) === -1) dayNames.push(log.dayName);
    });

    var dayOptions = dayNames.map(function (name) {
      return '<option value="' + esc(name) + '">' + esc(name) + '</option>';
    }).join('');

    var entries = logs.length ? logs.map(function (log) {
      var logPrCount = (log.prs || []).length;
      var searchParts = [log.dayName, UI.fmtDate(log.date)];
      var exerciseMarkup = log.entries.map(function (entry) {
        searchParts.push(entry.name);
        if (entry.note) searchParts.push(entry.note);
        var workingCount = entry.sets.filter(function (set) { return !set.warmup; }).length;
        var workingOrdinal = 0;
        var rows = entry.sets.map(function (set) {
          var label;
          if (set.warmup) {
            label = 'W';
          } else {
            workingOrdinal += 1;
            label = String(workingOrdinal).padStart(2, '0');
          }
          return '<tr' + (set.warmup ? ' class="is-warmup"' : '') + '>' +
            '<td class="num">' + label + '</td>' +
            '<td class="num">' + (set.weightKg > 0 ? esc(S.formatWeight(set.weightKg, units)) : 'BW') + '</td>' +
            '<td class="num">' + set.reps + '</td>' +
            '<td class="num">' + set.rir + '</td>' +
          '</tr>';
        }).join('');
        var entryPrs = entry.prs || [];
        return '<div class="logbook-ex">' +
          '<div class="logbook-ex-head">' +
            '<div><div class="pr-name">' + esc(entry.name) + '</div><div class="pr-sub">' + esc(D.muscleName(entry.muscle)) + ' · ' + workingCount + ' working sets' + (entry.sets.length > workingCount ? ' + ' + (entry.sets.length - workingCount) + ' warm-up' : '') + '</div></div>' +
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

      return '<details class="logbook-entry" data-log-day="' + esc(log.dayName) + '" data-log-search="' + esc(searchParts.join(' ').toLowerCase()) + '">' +
        '<summary class="logbook-summary">' +
          '<span class="logbook-date">' + esc(UI.fmtDate(log.date)) + '</span>' +
          '<span class="logbook-day">' + esc(log.dayName) + '</span>' +
          '<span class="logbook-meta">' + setsOf(log) + ' working sets · ' + esc(S.formatVolume(volumeOf(log))) + (log.durationSec ? ' · ' + esc(UI.fmtDuration(log.durationSec)) : '') + (logPrCount ? ' · <span class="pr-inline">🏆 ' + logPrCount + ' PR' + (logPrCount > 1 ? 's' : '') + '</span>' : '') + '</span>' +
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
    }).join('') : '';

    var historyEmpty = logs.length
      ? '<div class="logbook-empty-filter" data-logbook-empty hidden><strong>No sessions match that filter.</strong><br>Try a different day or exercise name.</div>'
      : '<div class="empty-state"><strong>The logbook is empty.</strong><br>Complete a session and every set, PR and volume total will land here.' +
          '<div class="empty-actions"><button class="btn btn-ghost btn-sm" type="button" data-action="load-sample-history" title="Populate 4 weeks of example sessions and bodyweight check-ins">' + icon('chart', 'icon-sm') + ' Load Sample History</button></div></div>';

    var logFilters = logs.length
      ? '<div class="logbook-filters">' +
          '<label class="logbook-search">' + icon('search', 'icon-sm') +
            '<input id="logbook-search" type="search" data-logbook-search placeholder="Filter by day or exercise…" autocomplete="off" aria-label="Filter sessions by workout day or exercise">' +
          '</label>' +
          (dayNames.length > 1
            ? '<select class="filter-select" data-logbook-day aria-label="Filter sessions by workout day"><option value="">All days</option>' + dayOptions + '</select>'
            : '') +
        '</div>'
      : '';

    var bwDeltaMarkup = '—';
    if (bwDelta != null) {
      var deltaRounded = S.toDisplayWeight(bwDelta, units);
      bwDeltaMarkup = (deltaRounded > 0 ? '+' : '') + formatAxisValue(deltaRounded) + ' ' + unitLabel;
    }

    var bwRows = bwSeries.slice().reverse().map(function (entry) {
      return '<div class="bw-row">' +
        '<span class="bw-row-date">' + esc(UI.fmtDate(entry.date)) + '</span>' +
        '<span class="bw-row-value mono">' + esc(S.formatWeight(entry.kg, units)) + '</span>' +
        '<button class="icon-btn square subtle danger" type="button" data-action="delete-bodyweight" data-date="' + esc(entry.date) + '" aria-label="Delete bodyweight check-in from ' + esc(UI.fmtDate(entry.date)) + '">' + icon('trash', 'icon-sm') + '</button>' +
      '</div>';
    }).join('');

    var bodyweightCard = '<section class="card card-pad bodyweight-card">' +
      '<div class="card-head">' +
        '<div><div class="card-kicker">Bodyweight log</div><h2 class="card-title">Weekly check-ins</h2><p class="help" style="margin-top:2px">Same time of day, same conditions, once a week.</p></div>' +
        '<span class="tag ' + (latestBw ? 'tag-good' : '') + '">' + (latestBw ? 'Latest ' + esc(S.formatWeight(latestBw.kg, units)) : 'No entries') + '</span>' +
      '</div>' +
      '<div class="bw-form">' +
        '<label class="bw-field"><span>Date</span><input id="bw-date" type="date" value="' + todayKey + '"></label>' +
        '<label class="bw-field"><span>Weight (' + unitLabel + ')</span><input id="bw-weight" type="number" inputmode="decimal" min="0" step="0.1" placeholder="' + (units === 'lb' ? '180' : '82') + '"></label>' +
        '<button class="btn btn-primary" type="button" data-action="log-bodyweight">' + icon('plus', 'icon-sm') + ' Log check-in</button>' +
      '</div>' +
      (latestBw
        ? '<div class="bw-latest"><div><span class="stat-label">Latest</span><span class="bw-latest-value">' + esc(S.formatWeight(latestBw.kg, units)) + '</span></div>' +
          '<div><span class="stat-label">Change</span><span class="bw-latest-change ' + (bwDelta > 0 ? 'is-up' : bwDelta < 0 ? 'is-down' : '') + '">' + bwDeltaMarkup + '</span></div>' +
          '<span class="bw-latest-date">' + esc(UI.fmtDate(latestBw.date)) + '</span></div>'
        : '<p class="help" style="margin:2px 0 10px">Add your first check-in to start the trend line.</p>') +
      lineChartMarkup(bwPoints, {
        gradientId: 'bw-fill',
        unit: unitLabel,
        width: 420,
        height: 190,
        minRange: units === 'lb' ? 5 : 2.5,
        ariaLabel: 'Bodyweight over time',
        empty: 'The bodyweight trace appears after your first check-in.'
      }) +
      (bwRows ? '<div class="bw-history">' + bwRows + '</div>' : '') +
    '</section>';

    return [
      '<div class="page-head">',
        '<div>',
          '<span class="eyebrow">Training diary</span>',
          '<h1 class="page-title">Logbook</h1>',
          '<p class="page-sub">Every completed session, newest first, plus your weekly bodyweight check-ins. Expand a day to inspect each set, see the PRs it produced, or remove an accidental entry.</p>',
        '</div>',
      '</div>',

      '<div class="logbook-layout">',
        '<div class="logbook-main">',
          '<section class="card card-pad logbook-card">',
            '<div class="card-head">',
              '<div><div class="card-kicker">Session history</div><h2 class="card-title">Completed sessions</h2></div>',
              '<span class="tag" data-logbook-count>' + logs.length + ' session' + (logs.length === 1 ? '' : 's') + ' · newest first</span>',
            '</div>',
            logFilters,
            '<div class="logbook-list">' + entries + '</div>',
            historyEmpty,
          '</section>',
        '</div>',
        '<aside class="logbook-side">',
          bodyweightCard,
        '</aside>',
      '</div>'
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
    var unitLabel = units === 'lb' ? 'lb' : 'kg';
    var total = S.totalVolume();
    var totalDisplay = units === 'lb' ? S.kgToLb(total) : total;

    var tracked = S.trackedExercises();
    var chartId = state.settings.chartExerciseId;
    var chartExercise = tracked.filter(function (t) { return t.id === chartId; })[0];
    if (!chartExercise && tracked.length) {
      chartExercise = tracked[0];
      chartId = chartExercise.id;
    }
    var strengthSeries = chartId ? S.exerciseStrengthSeries(chartId) : [];

    function pointFor(item, key) {
      var value = S.toDisplayWeight(item[key], units);
      return {
        value: value,
        label: UI.fmtDateShort(item.date),
        axisLabel: UI.fmtDateShort(item.date),
        display: formatAxisValue(value)
      };
    }

    var e1rmPoints = strengthSeries.map(function (item) { return pointFor(item, 'e1rm'); });
    var topWeightPoints = strengthSeries.map(function (item) { return pointFor(item, 'topWeight'); });
    var latestE1rm = e1rmPoints.length ? e1rmPoints[e1rmPoints.length - 1] : null;
    var latestTop = topWeightPoints.length ? topWeightPoints[topWeightPoints.length - 1] : null;

    var exerciseSelectMarkup = tracked.length
      ? '<select class="chart-select" data-chart-exercise aria-label="Choose an exercise to chart">' +
          tracked.map(function (t) {
            return '<option value="' + esc(t.id) + '"' + (t.id === chartId ? ' selected' : '') + '>' + esc(t.name) + ' · ' + t.sessions + ' session' + (t.sessions === 1 ? '' : 's') + '</option>';
          }).join('') +
        '</select>'
      : '<span class="tag">No lifts tracked yet</span>';

    var strengthCard = '<section class="card card-pad logbook-chart-card">' +
      '<div class="card-head">' +
        '<div><div class="card-kicker">Strength trace</div><h2 class="card-title">Estimated 1RM &amp; top weight</h2><p class="help" style="margin-top:2px">Working sets only. e1RM = weight × (1 + reps ÷ 30).</p></div>' +
        '<span class="tag">' + unitLabel + '</span>' +
      '</div>' +
      '<div class="chart-select-row">' + exerciseSelectMarkup + '</div>' +
      '<div class="chart-grid">' +
        '<div class="chart-panel">' +
          '<div class="chart-panel-head"><span>Estimated 1RM</span><span class="mono">' + (latestE1rm ? esc(latestE1rm.display) + ' ' + unitLabel : '—') + '</span></div>' +
          lineChartMarkup(e1rmPoints, {
            gradientId: 'e1rm-fill',
            unit: unitLabel,
            ariaLabel: 'Estimated one-rep max over time' + (chartExercise ? ' for ' + chartExercise.name : ''),
            empty: 'Finish a session with this lift to draw the e1RM trace.'
          }) +
        '</div>' +
        '<div class="chart-panel">' +
          '<div class="chart-panel-head"><span>Top working weight</span><span class="mono">' + (latestTop ? esc(latestTop.display) + ' ' + unitLabel : '—') + '</span></div>' +
          lineChartMarkup(topWeightPoints, {
            gradientId: 'top-fill',
            unit: unitLabel,
            minRange: units === 'lb' ? 10 : 5,
            ariaLabel: 'Top working weight over time' + (chartExercise ? ' for ' + chartExercise.name : ''),
            empty: 'Finish a session with this lift to draw the load trace.'
          }) +
        '</div>' +
      '</div>' +
    '</section>';

    var prGroups = [
      { id: 'all', label: 'All' },
      { id: 'chest', label: 'Chest' },
      { id: 'back', label: 'Back' },
      { id: 'legs', label: 'Legs' },
      { id: 'shoulders', label: 'Shoulders' },
      { id: 'arms', label: 'Arms' }
    ];

    var filterPills = prGroups.map(function (group) {
      return '<button class="filter-pill' + (group.id === 'all' ? ' is-active' : '') + '" type="button" data-action="pr-filter" data-group="' + group.id + '" aria-pressed="' + (group.id === 'all' ? 'true' : 'false') + '">' + group.label + '</button>';
    }).join('');

    var prRows = prs.length ? prs.map(function (pr) {
      var heaviest = '—';
      if (pr.heaviestSet) {
        heaviest = pr.heaviestSet.weightKg > 0
          ? esc(S.formatWeight(pr.heaviestSet.weightKg)) + ' × ' + pr.heaviestSet.reps
          : 'BW × ' + pr.heaviestSet.reps;
      }
      var trend = pr.trend == null ? '<span class="muted">—</span>' :
        '<span class="tag ' + (pr.trend > 0 ? 'tag-good' : pr.trend < 0 ? 'tag-warn' : '') + '">' + (pr.trend > 0 ? '+' : '') + pr.trend + '%</span>';
      return '<tr data-pr-muscles="' + esc(pr.muscle || '') + '">' +
        '<td><div class="pr-name">' + esc(pr.name) + '</div><div class="pr-sub">' + esc(D.muscleName(pr.muscle)) + ' · ' + esc(UI.fmtDateShort(pr.date || state.createdAt)) + '</div></td>' +
        '<td class="num">' + heaviest + '</td>' +
        '<td class="num">' + (pr.bestE1rm > 0 ? esc(S.formatWeight(pr.bestE1rm)) : '<span class="muted">BW</span>') + '</td>' +
        '<td>' + trend + '</td>' +
      '</tr>';
    }).join('') : '<tr><td colspan="4"><div class="pr-empty muted">No PRs yet. Complete a session and the heaviest-set and e1RM records appear here.</div></td></tr>';

    var sessions = logs.length;
    var currentWeek = series[series.length - 1];
    var chartTotal = series.reduce(function (sum, week) { return sum + week.volume; }, 0);
    var chartUnit = units === 'lb' ? 'lb' : 'kg';
    var displayChartTotal = units === 'lb' ? S.kgToLb(chartTotal) : chartTotal;

    return [
      '<div class="page-head">',
        '<div>',
          '<span class="eyebrow">Performance telemetry</span>',
          '<h1 class="page-title">Progress</h1>',
          '<p class="page-sub">Strength trends, weekly volume and all-time personal records in one place. Estimates use the Epley formula from your best logged set.</p>',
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
              '<div><div class="card-kicker">8-week trace</div><h2 class="card-title">Weekly volume</h2><p class="help" style="margin-top:2px">' + (currentWeek ? currentWeek.sessions : 0) + ' session' + (currentWeek && currentWeek.sessions === 1 ? '' : 's') + ' this week · ' + esc(S.formatVolume(currentWeek ? currentWeek.volume : 0)) + '</p></div>',
              '<span class="tag">' + UI.compactNumber(displayChartTotal) + ' ' + chartUnit + ' total</span>',
            '</div>',
            UI.chartMarkup(series),
            (logs.length ? '' : '<p class="help" style="margin-top:8px">The trace fills in as you complete sessions.</p>'),
          '</section>',
          strengthCard,
        '</div>',

        '<div class="stack">',
          '<section class="card card-pad" data-pr-card>',
            '<div class="card-head">',
              '<div><div class="card-kicker">Strength</div><h2 class="card-title">Personal records</h2></div>',
              '<span class="tag" data-pr-count>' + (prs.length ? prs.length + (prs.length === 1 ? ' lift' : ' lifts') : 'e1RM') + '</span>',
            '</div>',
            '<div class="pr-filters">' + filterPills + '</div>',
            '<div class="table-scroll">',
              '<table class="data-table pr-table">',
                '<thead><tr><th>Exercise</th><th>Heaviest set</th><th>Best e1RM</th><th>Trend</th></tr></thead>',
                '<tbody>' + prRows +
                  '<tr class="pr-filter-empty" data-pr-empty hidden><td colspan="4"><div class="pr-empty muted">No PRs in that muscle group yet.</div></td></tr>' +
                '</tbody>',
              '</table>',
            '</div>',
            '<p class="help" style="margin-top:12px">Trend compares your latest session against the one before it, not the all-time PR.</p>',
          '</section>',

          '<section class="card card-pad">',
            '<div class="card-head">',
              '<div><div class="card-kicker">Portability</div><h2 class="card-title">Backup &amp; restore</h2></div>',
              '<span class="tag ' + (logs.length ? 'tag-good' : '') + '">' + (logs.length ? 'Local only' : 'Empty') + '</span>',
            '</div>',
            '<p class="help" style="margin-bottom:14px">Export a JSON file containing your program, profile, settings and complete session history. Import it on any browser to restore.</p>',
            '<div class="backup-actions">',
              '<button class="btn btn-outline" type="button" data-action="export-data">' + icon('download', 'icon-sm') + ' Export JSON</button>',
              '<button class="btn btn-ghost" type="button" data-action="import-data">' + icon('upload', 'icon-sm') + ' Import JSON</button>',
              '<button class="btn btn-ghost" type="button" data-action="load-sample-history" title="Populate 4 weeks of example sessions and bodyweight check-ins">' + icon('chart', 'icon-sm') + ' Load Sample History</button>',
            '</div>',
            '<p class="help" style="margin-top:12px">Browser storage can be cleared without warning. Keep a recent backup outside this browser.</p>',
            '<div class="danger-zone" style="margin-top:16px">',
              '<h4>Reset all data</h4>',
              '<p>Delete the active program, session history, bodyweight check-ins, profile and settings, then return to the landing page.</p>',
              '<button class="btn btn-danger btn-sm" type="button" data-action="reset-data">' + icon('trash', 'icon-sm') + ' Reset all data</button>',
            '</div>',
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
