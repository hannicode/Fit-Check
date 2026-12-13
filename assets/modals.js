/* FitCheck — settings, routine editing modals, exercise picker, log detail. */
(function () {
  'use strict';

  var FC = window.FC = window.FC || {};
  var D = FC.data;
  var S = FC.store;
  var UI = FC.ui;

  var esc = UI.esc;
  var icon = UI.icon;
  var fmtRest = UI.fmtRest;
  var settingsHeightUnit = 'cm';

  function findDay(dayId) {
    var program = S.get().program;
    if (!program) return null;
    return program.days.filter(function (d) { return d.id === dayId; })[0] || null;
  }

  function findExercise(dayId, exId) {
    var day = findDay(dayId);
    if (!day) return null;
    var ex = day.exercises.filter(function (e) { return e.id === exId; })[0] || null;
    return ex ? { day: day, ex: ex } : null;
  }

  function equipTag(ex) {
    return ex.equip === 'gym' ? 'Gym' : ex.equip === 'dumbbell' ? 'Dumbbells' : 'Bodyweight';
  }

  function themeSettingsCard(theme, selected) {
    return '<button class="theme-card' + (selected ? ' is-selected' : '') + '" type="button" data-action="set-theme" data-theme-card="' + esc(theme.id) + '" data-theme="' + esc(theme.id) + '" aria-pressed="' + (selected ? 'true' : 'false') + '">' +
      '<span class="swatches" aria-hidden="true">' + theme.swatches.map(function (c) { return '<span style="background:' + esc(c) + '"></span>'; }).join('') + '</span>' +
      '<span><span class="tc-name">' + esc(theme.name) + '</span><span class="tc-note">' + esc(theme.note) + '</span></span>' +
    '</button>';
  }

  function syncSettingsNutrition() {
    var state = S.get();
    var output = document.querySelector('[data-nutrition-container="settings"]');
    if (output) output.innerHTML = UI.nutritionOutputHTML(state.profile, 'settings');
    var summary = document.querySelector('[data-nutrition-summary="settings"]');
    if (summary) {
      var n = S.nutrition(state.profile);
      summary.textContent = n.protein + ' g protein · ' + n.calories.toLocaleString('en-US') + ' kcal · ' + n.carbs + ' g carbs · ' + n.fat + ' g fat.';
    }
    document.querySelectorAll('[data-action="set-units"]').forEach(function (btn) {
      var active = btn.getAttribute('data-units') === state.settings.units;
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function refreshSettingsBio(focusSelector) {
    var state = S.get();
    var container = document.querySelector('[data-bio-container="settings"]');
    if (container) {
      container.innerHTML = UI.biometricsHTML(state.profile, {
        source: 'settings',
        weightUnit: state.settings.units,
        heightUnit: settingsHeightUnit,
        layout: 'stack'
      });
    }
    syncSettingsNutrition();
    if (focusSelector) {
      var target = document.querySelector(focusSelector);
      if (target) target.focus({ preventScroll: true });
    }
  }

  function settingsBioField(field, value) {
    if (value === '') return;
    var state = S.get();
    var p = state.profile;
    if (field === 'bodyweight') {
      p.bodyweightKg = S.clamp(S.toKg(value, state.settings.units) || 75, 25, 350);
    } else if (field === 'heightCm') {
      p.heightCm = S.clamp(Math.round(S.num(value, p.heightCm || 175)), 120, 250);
    } else if (field === 'heightFt' || field === 'heightIn') {
      var total = Math.round(p.heightCm / 2.54);
      var feet = Math.floor(total / 12);
      var inches = total - feet * 12;
      if (field === 'heightFt') feet = S.clamp(S.num(value, feet), 3, 8);
      else inches = S.clamp(S.num(value, inches), 0, 11.99);
      p.heightCm = S.clamp(Math.round((feet * 12 + inches) * 2.54), 120, 250);
    } else if (field === 'age') {
      p.age = S.clamp(Math.round(S.num(value, p.age || 25)), 14, 90);
    }
    S.save();
    syncSettingsNutrition();
  }

  function settingsBioUnit(kind, unit) {
    if (kind === 'weight') {
      S.setUnits(unit === 'lb' ? 'lb' : 'kg');
      UI.syncChrome(FC.app && FC.app.currentView ? FC.app.currentView() : '');
    } else {
      settingsHeightUnit = unit === 'ft' ? 'ft' : 'cm';
    }
    refreshSettingsBio('[data-action="bio-unit"][data-bio-kind="' + kind + '"][data-bio-unit="' + unit + '"]');
  }

  function settingsBioSex(sex) {
    S.get().profile.sex = sex === 'female' ? 'female' : 'male';
    S.save();
    refreshSettingsBio('[data-action="bio-sex"][data-bio-sex="' + S.get().profile.sex + '"]');
  }

  function openSettings() {
    var state = S.get();
    var profile = state.profile;
    var units = state.settings.units;
    var program = state.program;
    var provider = D.GOALS.filter(function (g) { return g.id === profile.goal; })[0] || D.GOALS[0];
    var nutrition = S.nutrition(profile);

    var body = '<div data-settings-modal>' +
      '<section class="settings-block">' +
        '<h4>Appearance</h4>' +
        '<p class="help">Four focused palettes. The choice is saved in this browser.</p>' +
        '<div class="theme-grid">' + D.THEMES.map(function (theme) {
          return themeSettingsCard(theme, state.settings.theme === theme.id);
        }).join('') + '</div>' +
        '<div class="settings-divider"></div>' +
        '<div class="field-row">' +
          '<div class="field"><span class="field-label">Weight units</span><div class="units-seg">' +
            '<button type="button" data-action="set-units" data-units="kg" aria-pressed="' + (units === 'kg' ? 'true' : 'false') + '">kg</button>' +
            '<button type="button" data-action="set-units" data-units="lb" aria-pressed="' + (units === 'lb' ? 'true' : 'false') + '">lbs</button>' +
          '</div></div>' +
          '<div class="field"><span class="field-label">Theme mode</span><div class="help" style="padding-top:8px"><span data-theme-mode>' + esc(D.themeById(state.settings.theme).mode) + ' · ' + esc(D.themeById(state.settings.theme).name) + '</span></div></div>' +
        '</div>' +
      '</section>' +
      '<div class="settings-divider"></div>' +
      '<div class="settings-grid">' +
        '<section class="settings-block">' +
          '<h4>Training profile</h4>' +
          '<p class="help">Used by the generator and progression targets.</p>' +
          '<dl class="summary-box">' +
            '<div class="summary-row"><dt>Level</dt><dd>' + esc(UI.levelName(profile.level)) + '</dd></div>' +
            '<div class="summary-row"><dt>Goal</dt><dd>' + esc(UI.goalName(profile.goal)) + '</dd></div>' +
            '<div class="summary-row"><dt>Schedule</dt><dd>' + esc(program ? program.splitName : profile.days + ' days') + '</dd></div>' +
            '<div class="summary-row"><dt>Equipment</dt><dd>' + esc(D.equipmentLabel(profile.equipment)) + '</dd></div>' +
            '<div class="summary-row"><dt>Priority</dt><dd>' + (profile.priority ? esc(D.muscleName(profile.priority)) : 'None') + '</dd></div>' +
          '</dl>' +
          '<div style="margin-top:12px"><button class="btn btn-outline btn-sm" type="button" data-action="new-program">Rebuild program</button></div>' +
        '</section>' +
        '<section class="settings-block">' +
          '<h4>Nutrition helper</h4>' +
          '<p class="help">Mifflin-St Jeor estimate. Goal: ' + esc(provider.name) + ' · ' + provider.proteinLb + ' g protein/lb · ' + (provider.surplus > 0 ? '+' : '') + provider.surplus + ' kcal.</p>' +
          '<div data-bio-container="settings">' + UI.biometricsHTML(profile, { source: 'settings', weightUnit: units, heightUnit: settingsHeightUnit, layout: 'stack' }) + '</div>' +
          '<div data-nutrition-container="settings">' + UI.nutritionOutputHTML(profile, 'settings') + '</div>' +
          '<p class="help" style="margin-top:9px" data-nutrition-summary="settings">' + nutrition.protein + ' g protein · ' + nutrition.calories.toLocaleString('en-US') + ' kcal · ' + nutrition.carbs + ' g carbs · ' + nutrition.fat + ' g fat.</p>' +
        '</section>' +
      '</div>' +
      '<div class="settings-divider"></div>' +
      '<section class="settings-block">' +
        '<h4>Backup & data</h4>' +
        '<p class="help">Everything is stored locally. Export a JSON file before clearing browser storage or moving devices.</p>' +
        '<div class="backup-actions">' +
          '<button class="btn btn-outline btn-sm" type="button" data-action="export-data">' + icon('download', 'icon-sm') + ' Export JSON</button>' +
          '<button class="btn btn-ghost btn-sm" type="button" data-action="import-data">' + icon('upload', 'icon-sm') + ' Import JSON</button>' +
          '<button class="btn btn-ghost btn-sm" type="button" data-action="new-program">' + icon('plus', 'icon-sm') + ' New program</button>' +
        '</div>' +
        '<p class="help" style="margin-top:9px">' + state.workoutHistory.length + ' sessions · ' + S.totalSets() + ' working sets · ' + esc(S.formatVolume(S.totalVolume())) + ' lifetime volume.</p>' +
      '</section>' +
      '<div class="settings-divider"></div>' +
      '<section class="danger-zone">' +
        '<h4>Reset FitCheck</h4>' +
        '<p>Delete the program, session history, profile and settings from this browser. Export a backup first if you need it.</p>' +
        '<button class="btn btn-danger btn-sm" type="button" data-action="reset-data">' + icon('trash', 'icon-sm') + ' Clear all data</button>' +
      '</section>' +
    '</div>';

    UI.openModal({
      title: 'Settings',
      subtitle: 'Appearance, training defaults and your local data.',
      size: 'md',
      body: body,
      onClose: function () {
        if (FC.app) FC.app.refresh();
      }
    });
  }

  function openExerciseEdit(dayId, exId) {
    var found = findExercise(dayId, exId);
    if (!found) { UI.toast('Exercise not found.', 'bad'); return; }
    var ex = found.ex;
    var body = '<form id="exercise-edit-form" novalidate>' +
      '<div class="field" style="margin-bottom:14px">' +
        '<span class="field-label">Movement</span>' +
        '<div style="font-size:.9375rem;font-weight:600">' + esc(ex.name) + '</div>' +
        '<div class="help">Target RIR = reps in reserve. Rest is in seconds.</div>' +
      '</div>' +
      '<div class="field-row" style="margin-bottom:12px">' +
        '<div class="field"><label for="edit-sets">Working sets</label><input class="input num" id="edit-sets" name="sets" type="number" min="1" max="12" step="1" value="' + ex.sets + '" data-autofocus></div>' +
        '<div class="field"><label for="edit-rir">Target RIR</label><select class="select num" id="edit-rir" name="rir">' +
          [0, 1, 2, 3, 4, 5].map(function (r) { return '<option value="' + r + '"' + (ex.rir === r ? ' selected' : '') + '>' + r + ' RIR</option>'; }).join('') +
        '</select></div>' +
      '</div>' +
      '<div class="field-row" style="margin-bottom:12px">' +
        '<div class="field"><label for="edit-rep-min">Rep range min</label><input class="input num" id="edit-rep-min" name="repMin" type="number" min="1" max="100" step="1" value="' + ex.repMin + '"></div>' +
        '<div class="field"><label for="edit-rep-max">Rep range max</label><input class="input num" id="edit-rep-max" name="repMax" type="number" min="1" max="100" step="1" value="' + ex.repMax + '"></div>' +
      '</div>' +
      '<div class="field" style="margin-bottom:12px">' +
        '<label for="edit-rest">Rest prescription (seconds)</label>' +
        '<input class="input num" id="edit-rest" name="rest" type="number" min="0" max="1200" step="15" value="' + ex.rest + '">' +
        '<p class="help">Shown in the routine as ' + fmtRest(ex.rest) + ' rest. FitCheck does not run a countdown timer.</p>' +
      '</div>' +
      '<p class="help" id="edit-error" style="color:var(--bad);min-height:1.2em"></p>' +
    '</form>';

    UI.openModal({
      title: 'Edit prescription',
      subtitle: 'Sets, rep range, RIR and rest prescription for this movement.',
      size: 'sm',
      body: body,
      footer: '<button class="btn btn-ghost" type="button" data-edit-cancel>Cancel</button>' +
        '<button class="btn btn-primary" type="submit" form="exercise-edit-form">Save changes</button>',
      onMount: function (modal) {
        modal.querySelector('[data-edit-cancel]').addEventListener('click', function () { UI.closeModal(); });
        modal.querySelector('#exercise-edit-form').addEventListener('submit', function (event) {
          event.preventDefault();
          var form = event.currentTarget;
          var sets = Math.round(S.num(form.sets.value, 0));
          var repMin = Math.round(S.num(form.repMin.value, 0));
          var repMax = Math.round(S.num(form.repMax.value, 0));
          var rir = Math.round(S.num(form.rir.value, 2));
          var rest = Math.round(S.num(form.rest.value, 0));
          var error = modal.querySelector('#edit-error');
          if (sets < 1 || sets > 12) { error.textContent = 'Sets must be between 1 and 12.'; return; }
          if (repMin < 1 || repMax < repMin) { error.textContent = 'Rep max must be greater than or equal to rep min.'; return; }
          if (rest < 0 || rest > 1200) { error.textContent = 'Rest must be 0–1200 seconds.'; return; }
          ex.sets = sets;
          ex.repMin = repMin;
          ex.repMax = repMax;
          ex.rir = S.clamp(rir, 0, 5);
          ex.rest = rest;
          S.save();
          UI.closeModal();
          if (FC.app) FC.app.refresh();
          UI.toast('Prescription updated.');
        });
      }
    });
  }

  function pickerItem(ex, action, dataAttrs) {
    return '<div class="picker-item">' +
      '<div class="picker-main">' +
        '<div class="picker-name">' + esc(ex.name) + '</div>' +
        '<div class="picker-meta"><span class="tag">' + esc(D.muscleName(ex.muscle)) + '</span><span class="tag">' + esc(equipTag(ex)) + '</span><span class="tag">' + esc(ex.type) + '</span></div>' +
      '</div>' +
      '<button class="btn btn-outline btn-sm" type="button" data-action="' + action + '" ' + dataAttrs + '>' + (action === 'perform-swap' ? 'Swap' : 'Add') + '</button>' +
    '</div>';
  }

  function openPicker(mode, dayId, exId) {
    var found = findExercise(dayId, exId);
    if (mode === 'swap' && !found) { UI.toast('Exercise not found.', 'bad'); return; }
    var current = found ? found.ex : null;
    var profile = S.get().profile;
    var allowed = D.EXERCISES.filter(function (ex) {
      return D.equipmentAllows(profile.equipment, ex) && (!current || ex.id !== current.exerciseId);
    });
    var availableMuscles = D.MUSCLES.filter(function (m) {
      return allowed.some(function (ex) { return ex.muscle === m.id; });
    });
    var query = '';
    var muscleFilter = mode === 'swap' && current ? current.muscle : 'all';

    function candidates() {
      var filtered = allowed.filter(function (ex) {
        if (muscleFilter !== 'all' && ex.muscle !== muscleFilter) return false;
        if (!query) return true;
        var haystack = (ex.name + ' ' + D.muscleName(ex.muscle) + ' ' + ex.pattern + ' ' + ex.type).toLowerCase();
        return haystack.indexOf(query) > -1;
      });
      if (mode === 'swap') {
        filtered.sort(function (a, b) {
          var aSame = current && a.pattern === current.pattern ? 0 : 1;
          var bSame = current && b.pattern === current.pattern ? 0 : 1;
          if (aSame !== bSame) return aSame - bSame;
          if (a.type !== b.type) return a.type === 'compound' ? -1 : 1;
          return a.name.localeCompare(b.name);
        });
      } else {
        var order = {};
        D.MUSCLES.forEach(function (m, i) { order[m.id] = i; });
        filtered.sort(function (a, b) {
          if (order[a.muscle] !== order[b.muscle]) return order[a.muscle] - order[b.muscle];
          return a.name.localeCompare(b.name);
        });
      }
      return filtered;
    }

    function listMarkup() {
      var list = candidates();
      if (!list.length) {
        return '<div class="picker-empty">No matching movements for this equipment. Try a different muscle or search term.</div>';
      }
      var html = '';
      var lastGroup = '';
      list.forEach(function (ex) {
        var group;
        if (mode === 'swap') {
          group = current && ex.pattern === current.pattern ? 'Similar movement pattern' : 'Same muscle group';
        } else {
          group = D.muscleName(ex.muscle);
        }
        if (group !== lastGroup) {
          html += '<div class="picker-group-label">' + esc(group) + '</div>';
          lastGroup = group;
        }
        html += pickerItem(ex, mode === 'swap' ? 'perform-swap' : 'perform-add',
          'data-day="' + esc(dayId) + '" data-ex="' + esc(exId || '') + '" data-exercise="' + esc(ex.id) + '"');
      });
      return html;
    }

    var body = '<div class="picker-toolbar">' +
      '<input class="input" type="search" placeholder="Search movements…" data-picker-search aria-label="Search exercises">' +
      (mode === 'add'
        ? '<select class="select" data-picker-muscle aria-label="Filter by muscle"><option value="all">All muscles</option>' + availableMuscles.map(function (m) {
            return '<option value="' + esc(m.id) + '">' + esc(m.name) + '</option>';
          }).join('') + '</select>'
        : '<span class="tag">' + esc(D.muscleName(current.muscle)) + '</span>') +
    '</div>' +
    '<div class="picker-list" data-picker-list>' + listMarkup() + '</div>';

    UI.openModal({
      title: mode === 'swap' ? 'Swap exercise' : 'Add exercise',
      subtitle: mode === 'swap'
        ? 'Same muscle, available equipment. Similar patterns are listed first.'
        : 'Only movements available with your selected equipment are shown.',
      size: 'md',
      body: body,
      footer: '<button class="btn btn-ghost" type="button" data-picker-cancel>Cancel</button>',
      onMount: function (modal) {
        var search = modal.querySelector('[data-picker-search]');
        var muscleSelect = modal.querySelector('[data-picker-muscle]');
        var list = modal.querySelector('[data-picker-list]');
        function refresh() {
          list.innerHTML = listMarkup();
        }
        search.addEventListener('input', function () {
          query = search.value.trim().toLowerCase();
          refresh();
        });
        if (muscleSelect) {
          muscleSelect.addEventListener('change', function () {
            muscleFilter = muscleSelect.value;
            refresh();
          });
        }
        modal.querySelector('[data-picker-cancel]').addEventListener('click', function () { UI.closeModal(); });
      }
    });
  }

  function swapProgramExercise(dayId, exId, newExerciseId) {
    var found = findExercise(dayId, exId);
    var lib = D.exerciseById(newExerciseId);
    if (!found || !lib) { UI.toast('Could not swap that exercise.', 'bad'); return; }
    var ex = found.ex;
    var previousMuscle = ex.muscle;
    ex.exerciseId = lib.id;
    ex.name = lib.name;
    ex.muscle = lib.muscle;
    ex.secondary = lib.secondary.slice();
    if (lib.muscle !== previousMuscle) ex.priority = false;
    S.save();
    UI.closeModal();
    if (FC.app) FC.app.refresh();
    UI.toast('Swapped in ' + lib.name + '.', 'good');
  }

  function addProgramExercise(dayId, exerciseId) {
    var day = findDay(dayId);
    var lib = D.exerciseById(exerciseId);
    if (!day || !lib) { UI.toast('Could not add that exercise.', 'bad'); return; }
    var profile = S.get().profile;
    var prescription = UI.defaultPrescription(lib, profile);
    day.exercises.push({
      id: S.uid('ex'),
      exerciseId: lib.id,
      name: lib.name,
      muscle: lib.muscle,
      secondary: lib.secondary.slice(),
      sets: prescription.sets,
      repMin: prescription.repMin,
      repMax: prescription.repMax,
      rir: prescription.rir,
      rest: prescription.rest,
      priority: false
    });
    S.save();
    UI.closeModal();
    if (FC.app) FC.app.refresh();
    UI.toast(lib.name + ' added to ' + day.name + '.', 'good');
  }

  function renameDay(dayId) {
    var day = findDay(dayId);
    if (!day) return;
    UI.openModal({
      title: 'Rename training day',
      subtitle: 'Keep the label short and descriptive.',
      size: 'sm',
      body: '<form id="rename-day-form"><div class="field"><label for="day-name-input">Day name</label>' +
        '<input class="input" id="day-name-input" name="name" type="text" maxlength="40" value="' + esc(day.name) + '" data-autofocus></div>' +
        '<p class="help" id="rename-error" style="color:var(--bad);min-height:1.2em"></p></form>',
      footer: '<button class="btn btn-ghost" type="button" data-rename-cancel>Cancel</button>' +
        '<button class="btn btn-primary" type="submit" form="rename-day-form">Save name</button>',
      onMount: function (modal) {
        modal.querySelector('[data-rename-cancel]').addEventListener('click', function () { UI.closeModal(); });
        modal.querySelector('#rename-day-form').addEventListener('submit', function (event) {
          event.preventDefault();
          var value = modal.querySelector('#day-name-input').value.trim();
          if (!value) { modal.querySelector('#rename-error').textContent = 'Give the day a name.'; return; }
          day.name = value.slice(0, 40);
          S.save();
          UI.closeModal();
          if (FC.app) FC.app.refresh();
          UI.toast('Day renamed.');
        });
      }
    });
  }

  function openLogDetails(logId) {
    var log = S.get().workoutHistory.filter(function (l) { return l.id === logId; })[0];
    if (!log) { UI.toast('Session not found.', 'bad'); return; }
    var entries = log.entries.map(function (entry) {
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
        return '<tr' + (set.warmup ? ' class="is-warmup"' : '') + '><td class="num">' + label + '</td><td class="num">' + (set.weightKg > 0 ? esc(S.formatWeight(set.weightKg)) : 'BW') + '</td><td class="num">' + set.reps + '</td><td class="num">' + set.rir + '</td></tr>';
      }).join('');
      var prTags = (entry.prs || []).map(function (pr) { return '<span class="tag tag-good">' + esc(pr.label) + '</span>'; }).join('');
      return '<div style="margin-bottom:18px">' +
        '<div style="display:flex;justify-content:space-between;gap:12px;align-items:baseline;margin-bottom:6px">' +
          '<div><div class="pr-name">' + esc(entry.name) + '</div><div class="pr-sub">' + esc(D.muscleName(entry.muscle)) + '</div></div>' +
          (prTags ? '<span class="pr-badge">🏆 PR</span>' : '<span class="tag">' + workingCount + ' working sets</span>') +
        '</div>' +
        '<table class="data-table"><thead><tr><th>Set</th><th>Weight</th><th>Reps</th><th>RIR</th></tr></thead><tbody>' + rows + '</tbody></table>' +
        (prTags ? '<div class="logbook-prs">' + prTags + '</div>' : '') +
      '</div>';
    }).join('');

    var totalSets = log.totalSets != null ? log.totalSets : S.logSets(log);
    var totalVolume = log.totalVolume != null ? log.totalVolume : S.logVolume(log);
    var body = '<div class="summary-stats">' +
        '<div class="summary-stat"><div class="label">Working sets</div><div class="value">' + totalSets + '</div></div>' +
        '<div class="summary-stat"><div class="label">Volume</div><div class="value">' + esc(S.formatVolume(totalVolume)) + '</div></div>' +
        '<div class="summary-stat"><div class="label">Duration</div><div class="value">' + esc(log.durationSec ? UI.fmtDuration(log.durationSec) : '—') + '</div></div>' +
      '</div>' +
      '<div class="inline-kv" style="margin-bottom:18px"><span><strong>' + esc(UI.fmtDate(log.date)) + '</strong></span><span>Started <strong>' + esc(new Date(log.startedAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })) + '</strong></span></div>' +
      entries;

    UI.openModal({
      title: log.dayName,
      subtitle: 'Session log · ' + UI.fmtDate(log.date, true),
      size: 'md',
      body: body,
      footer: '<button class="btn btn-outline" type="button" data-log-close>Close</button>',
      onMount: function (modal) {
        modal.querySelector('[data-log-close]').addEventListener('click', function () { UI.closeModal(); });
      }
    });
  }

  UI.openSettings = openSettings;
  UI.settingsBioField = settingsBioField;
  UI.settingsBioUnit = settingsBioUnit;
  UI.settingsBioSex = settingsBioSex;
  UI.openExerciseEdit = openExerciseEdit;
  UI.openPicker = openPicker;
  UI.openSwapExercise = function (dayId, exId) { openPicker('swap', dayId, exId); };
  UI.openAddExercise = function (dayId) { openPicker('add', dayId); };
  UI.renameDay = renameDay;
  UI.openLogDetails = openLogDetails;
  UI.swapProgramExercise = swapProgramExercise;
  UI.addProgramExercise = addProgramExercise;
  UI.isSettingsOpen = function () { return !!document.querySelector('[data-settings-modal]'); };
})();
