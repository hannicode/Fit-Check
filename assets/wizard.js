/* FitCheck — guided onboarding and new-program wizard. */
(function () {
  'use strict';

  var FC = window.FC = window.FC || {};
  var D = FC.data;
  var S = FC.store;
  var UI = FC.ui;

  var esc = UI.esc;
  var icon = UI.icon;
  var wizardState = null;

  var STEP_LABELS = ['Level', 'Schedule', 'Focus', 'Theme'];

  function choiceCard(options) {
    var selected = options.selected;
    return '<button class="choice-card' + (selected ? ' is-selected' : '') + '" type="button" ' +
      'data-action="wiz-set" data-key="' + esc(options.key) + '" data-value="' + esc(options.value) + '" aria-pressed="' + (selected ? 'true' : 'false') + '">' +
      '<div class="choice-head">' +
        '<div>' +
          (options.kicker ? '<div class="card-kicker">' + esc(options.kicker) + '</div>' : '') +
          '<div class="choice-title">' + esc(options.title) + '</div>' +
        '</div>' +
        '<span class="choice-mark">' + icon('check') + '</span>' +
      '</div>' +
      (options.desc ? '<p class="choice-desc">' + esc(options.desc) + '</p>' : '') +
      (options.detail ? '<p class="help" style="margin-top:8px">' + esc(options.detail) + '</p>' : '') +
    '</button>';
  }

  function themeCard(theme, selected) {
    return '<button class="theme-card' + (selected ? ' is-selected' : '') + '" type="button" data-action="wiz-theme" data-theme="' + esc(theme.id) + '" aria-pressed="' + (selected ? 'true' : 'false') + '">' +
      '<span class="swatches" aria-hidden="true">' + theme.swatches.map(function (c) { return '<span style="background:' + esc(c) + '"></span>'; }).join('') + '</span>' +
      '<span><span class="tc-name">' + esc(theme.name) + '</span><span class="tc-note">' + esc(theme.note) + '</span></span>' +
    '</button>';
  }

  function currentSplit() {
    return D.recommendSplit(wizardState.draft.days, wizardState.draft.level);
  }

  function stepLevel() {
    return '<span class="eyebrow">Step 01 / Calibration</span>' +
      '<h3 class="wizard-title" tabindex="-1">How much structure have you already built?</h3>' +
      '<p class="wizard-lede">This sets the floor for volume, exercise complexity and how aggressively the block progresses.</p>' +
      '<div class="wizard-section">' +
        '<div class="wizard-label"><span>Experience level</span><span>Volume calibration</span></div>' +
        '<div class="choice-grid">' +
          D.LEVELS.map(function (level) {
            return choiceCard({
              key: 'level', value: level.id, selected: wizardState.draft.level === level.id,
              kicker: level.kicker, title: level.name, desc: level.desc, detail: level.detail
            });
          }).join('') +
        '</div>' +
      '</div>' +
      '<div class="form-note" style="margin-top:16px"><strong>Why it matters:</strong> experienced lifters can recover from and benefit from more weekly sets. Beginners generally progress on lower volume while technique is still being built.</div>';
  }

  function stepSchedule() {
    var split = currentSplit();
    var daysButtons = [2, 3, 4, 5, 6].map(function (days) {
      var selected = wizardState.draft.days === days;
      return '<button class="day-option' + (selected ? ' is-selected' : '') + '" type="button" data-action="wiz-set" data-key="days" data-value="' + days + '" aria-pressed="' + (selected ? 'true' : 'false') + '">' + days + '</button>';
    }).join('');
    var equipment = D.EQUIPMENT.map(function (eq) {
      return choiceCard({
        key: 'equipment', value: eq.id, selected: wizardState.draft.equipment === eq.id,
        title: eq.name, desc: eq.desc, detail: eq.note
      });
    }).join('');
    var splitDays = split.keys.map(function (key) {
      var bp = D.BLUEPRINTS[key];
      return '<span>' + esc(bp ? bp.name : key) + '</span>';
    }).join('');

    return '<span class="eyebrow">Step 02 / Schedule</span>' +
      '<h3 class="wizard-title" tabindex="-1">How many days can you actually train?</h3>' +
      '<p class="wizard-lede">Choose the days you can sustain, not the days that sound impressive. The split recommendation updates automatically.</p>' +
      '<div class="wizard-section">' +
        '<div class="wizard-label"><span>Training days per week</span><span>' + wizardState.draft.days + ' days</span></div>' +
        '<div class="day-options">' + daysButtons + '</div>' +
      '</div>' +
      '<div class="wizard-section">' +
        '<div class="wizard-label"><span>Equipment access</span><span>Changes exercise choice</span></div>' +
        '<div class="choice-grid three">' + equipment + '</div>' +
      '</div>' +
      '<div class="recommend-box" aria-live="polite">' +
        '<div class="rb-kicker">Recommended split</div>' +
        '<h4>' + esc(split.name) + '</h4>' +
        '<p>' + esc(split.why) + '</p>' +
        '<div class="split-days">' + splitDays + '</div>' +
      '</div>';
  }

  function stepFocus() {
    var draft = wizardState.draft;
    var goal = D.goalById(draft.goal);
    var goals = D.GOALS.map(function (item) {
      return choiceCard({
        key: 'goal', value: item.id, selected: draft.goal === item.id,
        title: item.name, desc: item.desc
      });
    }).join('');
    var priorities = D.PRIORITIES.map(function (item) {
      var selected = draft.priority === item.id;
      return '<button class="priority-chip' + (selected ? ' is-selected' : '') + '" type="button" data-action="wiz-set" data-key="priority" data-value="' + esc(item.id) + '" aria-pressed="' + (selected ? 'true' : 'false') + '">' + esc(item.name) + '</button>';
    }).join('');
    var activity = S.activityFactor(draft.days);

    return '<span class="eyebrow">Step 03 / Focus</span>' +
      '<h3 class="wizard-title" tabindex="-1">What should the block bias toward?</h3>' +
      '<p class="wizard-lede">The goal adjusts rep ranges, rest and RIR. A priority muscle receives extra weekly isolation sets across two days.</p>' +
      '<div class="wizard-section">' +
        '<div class="wizard-label"><span>Primary goal</span></div>' +
        '<div class="choice-grid">' + goals + '</div>' +
      '</div>' +
      '<div class="wizard-section">' +
        '<div class="wizard-label"><span>Priority muscle</span><span>Optional</span></div>' +
        '<div class="priority-grid">' + priorities + '</div>' +
      '</div>' +
      '<div class="wizard-section">' +
        '<div class="wizard-label"><span>Daily intake helper</span><span>Mifflin-St Jeor</span></div>' +
        '<div class="nutrition-helper">' +
          '<div class="nh-head"><span class="nh-title">Protein & calorie target</span><span class="tag">Optional</span></div>' +
          '<div data-bio-container="wizard">' + UI.biometricsHTML(draft, {
            source: 'wizard', weightUnit: draft.weightUnit, heightUnit: draft.heightUnit
          }) + '</div>' +
          '<div data-nutrition-container="wizard">' + UI.nutritionOutputHTML(draft, 'wizard') + '</div>' +
          '<p class="help" style="margin-top:9px">BMR uses the Mifflin-St Jeor equation, multiplied by ' + activity.toFixed(3).replace(/0+$/, '').replace(/\.$/, '') + '× for ' + draft.days + ' training days, then the goal adjustment (' + (goal.surplus > 0 ? '+' : '') + goal.surplus + ' kcal). Protein target ' + goal.proteinLb + ' g/lb. Adjust to real-world changes. Not medical advice.</p>' +
        '</div>' +
      '</div>';
  }

  function stepTheme() {
    var split = currentSplit();
    var state = S.get();
    var units = state.settings.units;
    var displayName = wizardState.draft.programName || ({
      muscle: 'Hypertrophy Block',
      lose: 'Recomposition Block',
      gain: 'Mass Block',
      strength: 'Strength Block'
    }[wizardState.draft.goal] || 'Training Block');
    return '<span class="eyebrow">Step 04 / Assembly</span>' +
      '<h3 class="wizard-title" tabindex="-1">Choose the surface. Then generate.</h3>' +
      '<p class="wizard-lede">The program is generated from your schedule, equipment and goal. Everything remains editable after creation.</p>' +
      '<div class="wizard-section">' +
        '<div class="wizard-label"><span>Interface theme</span><span>Saves with the program</span></div>' +
        '<div class="theme-grid">' + D.THEMES.map(function (theme) {
          return themeCard(theme, wizardState.draft.theme === theme.id);
        }).join('') + '</div>' +
      '</div>' +
      '<div class="wizard-section">' +
        '<div class="field">' +
          '<label for="wiz-program-name">Program name</label>' +
          '<input class="input" id="wiz-program-name" type="text" maxlength="60" value="' + esc(wizardState.draft.programName) + '" placeholder="' + esc(displayName) + '" data-wizard-input="programName">' +
        '</div>' +
      '</div>' +
      '<div class="wizard-section">' +
        '<div class="wizard-label"><span>Review</span><span>' + wizardState.draft.days + ' training days</span></div>' +
        '<dl class="summary-box">' +
          '<div class="summary-row"><dt>Level</dt><dd>' + esc(UI.levelName(wizardState.draft.level)) + '</dd></div>' +
          '<div class="summary-row"><dt>Split</dt><dd>' + esc(split.name) + ' · ' + wizardState.draft.days + ' days</dd></div>' +
          '<div class="summary-row"><dt>Equipment</dt><dd>' + esc(D.equipmentLabel(wizardState.draft.equipment)) + '</dd></div>' +
          '<div class="summary-row"><dt>Goal</dt><dd>' + esc(UI.goalName(wizardState.draft.goal)) + '</dd></div>' +
          '<div class="summary-row"><dt>Priority</dt><dd>' + (wizardState.draft.priority ? esc(D.muscleName(wizardState.draft.priority)) + ' · extra isolation volume' : 'No priority muscle') + '</dd></div>' +
          '<div class="summary-row"><dt>Intake</dt><dd>' + S.nutrition(wizardState.draft).protein + ' g protein · ' + S.nutrition(wizardState.draft).calories.toLocaleString('en-US') + ' kcal at ' + esc(S.formatWeight(wizardState.draft.bodyweightKg, units)) + '</dd></div>' +
          '<div class="summary-row"><dt>Theme</dt><dd>' + esc(D.themeById(wizardState.draft.theme).name) + '</dd></div>' +
        '</dl>' +
      '</div>' +
      (state.program ? '<div class="form-note" style="margin-top:16px"><strong>This replaces the current routine.</strong> Session history and PRs are kept. An active session would be discarded.</div>' : '');
  }

  function stepContent() {
    if (wizardState.step === 0) return stepLevel();
    if (wizardState.step === 1) return stepSchedule();
    if (wizardState.step === 2) return stepFocus();
    return stepTheme();
  }

  function railMarkup() {
    return '<aside class="wizard-rail">' +
      '<span class="eyebrow">Build sequence</span>' +
      '<div class="wizard-steps">' + STEP_LABELS.map(function (label, i) {
        var cls = i === wizardState.step ? ' is-active' : i < wizardState.step ? ' is-done' : '';
        return '<div class="wizard-step' + cls + '"><span class="ws-num">' + (i < wizardState.step ? '✓' : ('0' + (i + 1))) + '</span><span class="ws-name">' + label + '</span></div>';
      }).join('') + '</div>' +
      '<div class="form-note" style="margin-top:24px"><strong>Local-only.</strong> Your answers never leave this browser.</div>' +
    '</aside>';
  }

  function footMarkup() {
    var last = wizardState.step === 3;
    var dots = STEP_LABELS.map(function (_, i) {
      return '<span class="step-dot' + (i === wizardState.step ? ' is-active' : '') + '"></span>';
    }).join('');
    return '<div class="wizard-foot">' +
      '<div style="display:flex;align-items:center;gap:12px">' +
        '<span class="mono" style="font-size:.625rem;color:var(--muted)">STEP ' + (wizardState.step + 1) + ' / 4</span>' +
        '<span class="step-dots" aria-hidden="true">' + dots + '</span>' +
      '</div>' +
      '<div class="foot-actions">' +
        (wizardState.step > 0 ? '<button class="btn btn-ghost" type="button" data-action="wiz-back">Back</button>' : '<button class="btn btn-ghost" type="button" data-action="wiz-cancel">Cancel</button>') +
        (last
          ? '<button class="btn btn-primary" type="button" data-action="wiz-generate">' + (S.get().program ? 'Replace program' : 'Generate program') + ' ' + icon('arrow') + '</button>'
          : '<button class="btn btn-primary" type="button" data-action="wiz-next">Continue ' + icon('arrow') + '</button>') +
      '</div>' +
    '</div>';
  }

  function renderWizard(focusHeading, focusSelector) {
    if (!wizardState) return;
    var root = document.getElementById('wizard-root');
    if (!root) return;
    root.innerHTML = '<div class="wizard">' + railMarkup() +
      '<div class="wizard-main">' +
        '<div class="wizard-content">' + stepContent() + '</div>' +
        footMarkup() +
      '</div>' +
    '</div>';
    if (focusHeading) {
      var heading = root.querySelector('.wizard-title');
      if (heading) heading.focus({ preventScroll: true });
    } else if (focusSelector) {
      var target = root.querySelector(focusSelector);
      if (target) target.focus({ preventScroll: true });
    }
  }

  function updateWizardNutrition() {
    if (!wizardState) return;
    var container = document.querySelector('[data-nutrition-container="wizard"]');
    if (container) {
      container.innerHTML = UI.nutritionOutputHTML(wizardState.draft, 'wizard');
    }
  }

  function refreshWizardBio(focusSelector) {
    if (!wizardState) return;
    var container = document.querySelector('[data-bio-container="wizard"]');
    if (container) {
      container.innerHTML = UI.biometricsHTML(wizardState.draft, {
        source: 'wizard',
        weightUnit: wizardState.draft.weightUnit,
        heightUnit: wizardState.draft.heightUnit
      });
    }
    updateWizardNutrition();
    if (focusSelector) {
      var target = document.querySelector(focusSelector);
      if (target) target.focus({ preventScroll: true });
    }
  }

  function setBioField(field, value) {
    if (!wizardState) return;
    var draft = wizardState.draft;
    if (value === '') return;
    if (field === 'bodyweight') {
      var kg = S.toKg(value, draft.weightUnit);
      draft.bodyweightKg = S.clamp(kg || 75, 25, 350);
    } else if (field === 'heightCm') {
      draft.heightCm = S.clamp(Math.round(S.num(value, draft.heightCm || 175)), 120, 250);
    } else if (field === 'heightFt' || field === 'heightIn') {
      var total = Math.round(draft.heightCm / 2.54);
      var feet = Math.floor(total / 12);
      var inches = total - feet * 12;
      if (field === 'heightFt') feet = S.clamp(S.num(value, feet), 3, 8);
      else inches = S.clamp(S.num(value, inches), 0, 11.99);
      draft.heightCm = S.clamp(Math.round((feet * 12 + inches) * 2.54), 120, 250);
    } else if (field === 'age') {
      draft.age = S.clamp(Math.round(S.num(value, draft.age || 25)), 14, 90);
    }
    updateWizardNutrition();
  }

  function setBioUnit(kind, unit) {
    if (!wizardState) return;
    if (kind === 'weight') wizardState.draft.weightUnit = unit === 'lb' ? 'lb' : 'kg';
    else wizardState.draft.heightUnit = unit === 'ft' ? 'ft' : 'cm';
    refreshWizardBio('[data-action="bio-unit"][data-bio-kind="' + kind + '"][data-bio-unit="' + unit + '"]');
  }

  function setBioSex(sex) {
    if (!wizardState) return;
    wizardState.draft.sex = sex === 'female' ? 'female' : 'male';
    refreshWizardBio('[data-action="bio-sex"][data-bio-sex="' + wizardState.draft.sex + '"]');
  }

  function openWizard() {
    var state = S.get();
    wizardState = {
      step: 0,
      generated: false,
      originalTheme: state.settings.theme,
      draft: {
        level: state.profile.level,
        days: state.profile.days,
        equipment: state.profile.equipment,
        goal: state.profile.goal,
        priority: state.profile.priority,
        bodyweightKg: state.profile.bodyweightKg,
        heightCm: state.profile.heightCm,
        age: state.profile.age,
        sex: state.profile.sex,
        weightUnit: state.settings.units,
        heightUnit: 'cm',
        programName: '',
        theme: state.settings.theme
      }
    };
    UI.openModal({
      title: state.program ? 'New program' : 'Build your program',
      subtitle: 'Four decisions. One complete, editable weekly block.',
      size: 'lg',
      className: 'modal-fit',
      body: '<div id="wizard-root"></div>',
      bodyClass: 'flush',
      onClose: function () {
        if (wizardState && !wizardState.generated) {
          S.applyTheme(wizardState.originalTheme);
          UI.syncChrome(FC.app && FC.app.currentView ? FC.app.currentView() : 'landing');
        }
        wizardState = null;
      }
    });
    renderWizard(true);
  }

  function nextStep() {
    if (!wizardState) return;
    if (wizardState.step < 3) {
      wizardState.step += 1;
      renderWizard(true);
    }
  }

  function prevStep() {
    if (!wizardState) return;
    if (wizardState.step > 0) {
      wizardState.step -= 1;
      renderWizard(true);
    }
  }

  function setChoice(key, value) {
    if (!wizardState) return;
    var draft = wizardState.draft;
    if (key === 'days') draft.days = S.clamp(parseInt(value, 10) || 3, 2, 6);
    else if (key === 'level') draft.level = value === 'experienced' ? 'experienced' : 'beginner';
    else if (key === 'equipment') draft.equipment = ['gym', 'dumbbell', 'bodyweight'].indexOf(value) > -1 ? value : 'gym';
    else if (key === 'goal') draft.goal = ['muscle', 'lose', 'gain', 'strength'].indexOf(value) > -1 ? value : 'muscle';
    else if (key === 'priority') draft.priority = D.MUSCLE_MAP[value] ? value : '';
    renderWizard(false, '[data-action="wiz-set"][data-key="' + key + '"][data-value="' + value + '"]');
  }

  function chooseTheme(themeId) {
    if (!wizardState) return;
    wizardState.draft.theme = D.themeById(themeId).id;
    S.applyTheme(wizardState.draft.theme);
    renderWizard(false, '[data-action="wiz-theme"][data-theme="' + wizardState.draft.theme + '"]');
  }

  function setText(field, value) {
    if (!wizardState) return;
    if (field === 'programName') wizardState.draft.programName = String(value).slice(0, 60);
  }

  function generate() {
    if (!wizardState) return;
    var state = S.get();
    var draft = wizardState.draft;
    var hadActive = !!state.activeSession;
    var program = FC.generator.generate({
      level: draft.level,
      days: draft.days,
      equipment: draft.equipment,
      goal: draft.goal,
      priority: draft.priority
    }, draft.programName);

    state.profile.level = draft.level;
    state.profile.days = draft.days;
    state.profile.equipment = draft.equipment;
    state.profile.goal = draft.goal;
    state.profile.priority = draft.priority;
    state.profile.bodyweightKg = draft.bodyweightKg;
    state.profile.heightCm = draft.heightCm;
    state.profile.age = draft.age;
    state.profile.sex = draft.sex;
    state.program = program;
    state.onboarded = true;
    state.activeSession = null;
    state.settings.theme = draft.theme;
    state.settings.units = draft.weightUnit === 'lb' ? 'lb' : 'kg';
    S.applyTheme(draft.theme);
    S.save();
    if (FC.session) FC.session.stopTimer(true);

    wizardState.generated = true;
    UI.closeModal();
    wizardState = null;
    FC.app.navigate('dashboard');
    UI.toast(program.name + ' generated · ' + program.days.length + ' days · ' + program.splitName + (hadActive ? ' · previous active session discarded' : ''), 'good');
  }

  UI.openWizard = openWizard;
  UI.wizardNext = nextStep;
  UI.wizardPrev = prevStep;
  UI.wizardSet = setChoice;
  UI.wizardTheme = chooseTheme;
  UI.wizardText = setText;
  UI.wizardGenerate = generate;
  UI.wizardBioField = setBioField;
  UI.wizardBioUnit = setBioUnit;
  UI.wizardBioSex = setBioSex;
  UI.updateWizardNutrition = updateWizardNutrition;
  UI.isWizardOpen = function () { return !!wizardState; };
})();
