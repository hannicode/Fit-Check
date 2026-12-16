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
      var kg = S.toKg(value, state.settings.units);
      p.bodyweightKg = S.clamp(kg > 0 ? kg : 75, 25, 350);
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
        '<p class="help">Shown in the routine as ' + fmtRest(ex.rest) + ' rest.</p>' +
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
          var error = modal.querySelector('#edit-error');
          if (!form.sets.value.trim() || !form.repMin.value.trim() || !form.repMax.value.trim() || !form.rest.value.trim()) {
            error.textContent = 'Fill in every numeric field with a valid value.';
            return;
          }
          var sets = Math.round(S.num(form.sets.value, 0));
          var repMin = Math.round(S.num(form.repMin.value, 0));
          var repMax = Math.round(S.num(form.repMax.value, 0));
          var rir = Math.round(S.num(form.rir.value, 2));
          var rest = Math.round(S.num(form.rest.value, 0));
          if (sets < 1 || sets > 12) { error.textContent = 'Sets must be between 1 and 12.'; return; }
          if (repMin < 1 || repMin > 100) { error.textContent = 'Rep min must be between 1 and 100.'; return; }
          if (repMax < repMin || repMax > 100) { error.textContent = 'Rep max must be between rep min and 100.'; return; }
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

  function equipmentTag(ex) {
    var labels = {
      gym: 'Gym',
      barbell: 'Barbell',
      dumbbell: 'Dumbbell',
      cable: 'Cable',
      machine: 'Machine',
      bodyweight: 'Bodyweight'
    };
    return labels[ex.equip] || 'Other';
  }

  function pickerItem(ex, action, dataAttrs) {
    var primary = D.subMuscleName(ex.primaryTarget);
    return '<div class="picker-item">' +
      '<div class="picker-main">' +
        '<div class="picker-name">' + esc(ex.name) + (ex.custom ? '<span class="tag tag-good picker-custom-tag">Custom</span>' : '') + '</div>' +
        '<div class="picker-meta">' +
          '<span class="tag">' + esc(D.muscleName(ex.muscle)) + '</span>' +
          (primary ? '<span class="tag tag-accent">' + esc(primary) + '</span>' : '') +
          '<span class="tag">' + esc(equipmentTag(ex)) + '</span>' +
          '<span class="tag">' + esc(ex.type) + '</span>' +
        '</div>' +
      '</div>' +
      '<button class="btn btn-outline btn-sm" type="button" data-action="' + action + '" ' + dataAttrs + '>' + (action === 'perform-swap' ? 'Swap' : 'Add') + '</button>' +
    '</div>';
  }

  function openPicker(mode, dayId, exId) {
    var found = findExercise(dayId, exId);
    if (mode === 'swap' && !found) { UI.toast('Exercise not found.', 'bad'); return; }
    var current = found ? found.ex : null;
    var profile = S.get().profile;
    var allowed = D.allExercises().filter(function (ex) {
      return D.equipmentAllows(profile.equipment, ex) && (!current || ex.id !== current.exerciseId);
    });
    var availableMuscles = D.MUSCLES.filter(function (m) {
      return allowed.some(function (ex) { return ex.muscle === m.id; });
    });
    function refreshAllowed() {
      allowed = D.allExercises().filter(function (ex) {
        return D.equipmentAllows(profile.equipment, ex) && (!current || ex.id !== current.exerciseId);
      });
    }
    var query = '';
    var muscleFilter = mode === 'swap' && current ? current.muscle : 'all';
    var targetFilter = 'all';
    var editingId = '';
    var pendingDelete = '';
    var draft = null;
    var search = null;
    var muscleSelect = null;
    var browse = null;
    var builder = null;
    var chips = null;
    var list = null;
    var modalBody = null;

    function candidates() {
      var filtered = allowed.filter(function (ex) {
        if (muscleFilter !== 'all' && ex.muscle !== muscleFilter) return false;
        if (targetFilter !== 'all' && ex.primaryTarget !== targetFilter) return false;
        if (!query) return true;
        var haystack = (ex.name + ' ' + D.muscleName(ex.muscle) + ' ' + (D.subMuscleName(ex.primaryTarget) || '') + ' ' + ex.pattern + ' ' + ex.type).toLowerCase();
        return haystack.indexOf(query) > -1;
      });
      if (mode === 'swap') {
        function swapRank(ex) {
          if (current && ex.primaryTarget === current.primaryTarget) return 0;
          if (current && ex.pattern === current.pattern) return 1;
          return 2;
        }
        filtered.sort(function (a, b) {
          var rank = swapRank(a) - swapRank(b);
          if (rank) return rank;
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
      var items = candidates();
      if (!items.length) {
        var prefill = search ? search.value.trim() : '';
        return '<div class="picker-empty">No matching movements for this equipment. Try another muscle, sub-muscle or search term.' +
          '<div class="picker-empty-action"><button class="btn btn-outline btn-sm" type="button" data-picker-create data-picker-prefill="' + esc(prefill) + '">' +
            icon('plus', 'icon-sm') + ' Create ' + (prefill ? '“' + esc(prefill) + '”' : 'custom exercise') +
          '</button></div></div>';
      }
      var html = '';
      var lastGroup = '';
      items.forEach(function (ex) {
        var group;
        if (mode === 'swap') {
          if (current && ex.primaryTarget === current.primaryTarget) group = 'Same sub-muscle';
          else if (current && ex.pattern === current.pattern) group = 'Similar movement pattern';
          else group = 'Same muscle group';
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

    function chipsMarkup() {
      if (!muscleFilter || muscleFilter === 'all') return '';
      var subs = D.subMusclesFor(muscleFilter);
      if (subs.length < 2) return '';
      var html = '<button class="filter-pill' + (targetFilter === 'all' ? ' is-active' : '') + '" type="button" data-picker-target="all" aria-pressed="' + (targetFilter === 'all' ? 'true' : 'false') + '">All ' + esc(D.muscleName(muscleFilter)) + '</button>';
      subs.forEach(function (sub) {
        var active = targetFilter === sub.id;
        html += '<button class="filter-pill' + (active ? ' is-active' : '') + '" type="button" data-picker-target="' + esc(sub.id) + '" aria-pressed="' + (active ? 'true' : 'false') + '">' + esc(sub.name) + '</button>';
      });
      return html;
    }

    function refreshChips() {
      if (!chips) return;
      chips.innerHTML = chipsMarkup();
      chips.hidden = !chips.innerHTML;
    }

    function refreshList() {
      if (list) list.innerHTML = listMarkup();
    }

    function startDraft(exercise) {
      if (exercise) {
        draft = {
          name: exercise.name,
          parent: exercise.muscle,
          primary: exercise.primaryTarget,
          secondaryMuscles: (exercise.secondaryMuscles || []).slice(),
          equip: exercise.equip,
          type: exercise.type
        };
      } else {
        var parent = muscleFilter === 'all'
          ? (mode === 'swap' && current ? current.muscle : 'chest')
          : muscleFilter;
        var subs = D.subMusclesFor(parent);
        var prefill = search ? search.value.trim() : '';
        draft = {
          name: prefill,
          parent: parent,
          primary: subs[0] ? subs[0].id : '',
          secondaryMuscles: [],
          equip: 'dumbbell',
          type: 'compound'
        };
      }
    }

    function customListMarkup() {
      var custom = S.getCustomExercises();
      if (!custom.length) {
        return '<p class="help picker-custom-empty">No custom exercises yet. Saved movements appear beside the built-in library and count toward weekly stimulus.</p>';
      }
      return '<div class="picker-custom-list-head"><span class="field-label">Your custom exercises</span><span class="tag">' + custom.length + '</span></div>' +
        custom.map(function (ex) {
          if (pendingDelete === ex.id) {
            return '<div class="picker-custom-row is-confirming">' +
              '<div class="picker-custom-main"><div class="picker-name">' + esc(ex.name) + '</div><div class="help">Remove from program and library?</div></div>' +
              '<button class="btn btn-danger btn-sm" type="button" data-picker-custom-confirm="' + esc(ex.id) + '">Remove</button>' +
              '<button class="btn btn-ghost btn-sm" type="button" data-picker-custom-cancel-delete>Keep</button>' +
            '</div>';
          }
          return '<div class="picker-custom-row">' +
            '<div class="picker-custom-main"><div class="picker-name">' + esc(ex.name) + '</div>' +
              '<div class="picker-meta"><span class="tag">' + esc(D.muscleName(ex.muscle)) + '</span><span class="tag tag-accent">' + esc(D.subMuscleName(ex.primaryTarget)) + '</span><span class="tag">' + esc(equipmentTag(ex)) + '</span></div>' +
            '</div>' +
            '<button class="btn btn-ghost btn-sm" type="button" data-picker-custom-edit="' + esc(ex.id) + '">' + icon('edit', 'icon-sm') + ' Edit</button>' +
            '<button class="btn btn-ghost btn-sm" type="button" data-picker-custom-delete="' + esc(ex.id) + '">' + icon('trash', 'icon-sm') + ' Delete</button>' +
          '</div>';
        }).join('');
    }

    function renderBuilder() {
      if (!builder || !draft) return;
      var parentOptions = D.MUSCLES.map(function (m) {
        return '<option value="' + esc(m.id) + '"' + (draft.parent === m.id ? ' selected' : '') + '>' + esc(m.name) + '</option>';
      }).join('');
      var primaryOptions = D.subMusclesFor(draft.parent).map(function (sub) {
        return '<option value="' + esc(sub.id) + '"' + (draft.primary === sub.id ? ' selected' : '') + '>' + esc(sub.name) + '</option>';
      }).join('');
      var parentList = [];
      var currentParent = null;
      D.MUSCLES.forEach(function (parent) {
        if (parent.id === draft.parent) currentParent = parent;
        else parentList.push(parent);
      });
      if (currentParent) parentList.unshift(currentParent);
      var secondaryChips = parentList.map(function (parent) {
        var subChips = D.subMusclesFor(parent.id).filter(function (sub) { return sub.id !== draft.primary; }).map(function (sub) {
          var active = draft.secondaryMuscles.indexOf(sub.id) > -1;
          return '<button class="filter-pill secondary-chip' + (active ? ' is-active' : '') + '" type="button" data-picker-secondary="' + esc(sub.id) + '" aria-pressed="' + (active ? 'true' : 'false') + '">' + esc(sub.name) + '</button>';
        }).join('');
        if (!subChips) return '';
        return '<div class="secondary-group"><span class="secondary-group-label">' + esc(parent.name) + '</span><div class="secondary-chip-row">' + subChips + '</div></div>';
      }).join('');
      var equipOptions = ['barbell', 'dumbbell', 'cable', 'machine', 'bodyweight'].map(function (id) {
        var labels = { barbell: 'Barbell', dumbbell: 'Dumbbell', cable: 'Cable', machine: 'Machine', bodyweight: 'Bodyweight' };
        return '<option value="' + id + '"' + (draft.equip === id ? ' selected' : '') + '>' + labels[id] + '</option>';
      }).join('');

      builder.innerHTML = '<div class="picker-builder-head">' +
          '<div><div class="field-label">' + (editingId ? 'Edit custom exercise' : 'Create custom exercise') + '</div>' +
            '<p class="help">Custom movements join the same library, swap ranking and weekly stimulus tracker.</p></div>' +
          '<button class="btn btn-ghost btn-sm" type="button" data-picker-builder-cancel>Back to list</button>' +
        '</div>' +
        '<form class="custom-ex-form" data-custom-form>' +
          '<div class="field"><label for="custom-ex-name">Exercise name</label>' +
            '<input class="input" id="custom-ex-name" type="text" maxlength="80" placeholder="e.g. Chest-Supported T-Bar Row" value="' + esc(draft.name) + '" data-custom-name>' +
          '</div>' +
          '<div class="field-row">' +
            '<div class="field"><label for="custom-ex-parent">Parent muscle group</label><select class="select" id="custom-ex-parent" data-custom-parent>' + parentOptions + '</select></div>' +
            '<div class="field"><label for="custom-ex-primary">Primary sub-muscle target</label><select class="select" id="custom-ex-primary" data-custom-primary>' + primaryOptions + '</select></div>' +
          '</div>' +
          '<div class="field"><span class="field-label">Secondary muscle(s) <span class="field-optional">optional</span></span>' +
            '<div class="secondary-groups">' + secondaryChips + '</div>' +
          '</div>' +
          '<div class="field-row">' +
            '<div class="field"><label for="custom-ex-equip">Equipment</label><select class="select" id="custom-ex-equip" data-custom-equip>' + equipOptions + '</select></div>' +
            '<div class="field"><label for="custom-ex-type">Mechanics</label><select class="select" id="custom-ex-type" data-custom-type>' +
              '<option value="compound"' + (draft.type === 'compound' ? ' selected' : '') + '>Compound</option>' +
              '<option value="isolation"' + (draft.type === 'isolation' ? ' selected' : '') + '>Isolation</option>' +
            '</select></div>' +
          '</div>' +
          '<p class="custom-form-error" data-custom-error></p>' +
          '<div class="custom-form-actions">' +
            '<button class="btn btn-primary" type="submit">' + (editingId ? 'Update exercise' : 'Save custom exercise') + '</button>' +
            '<button class="btn btn-ghost" type="button" data-picker-builder-cancel>Cancel</button>' +
          '</div>' +
        '</form>' +
        '<div class="picker-custom-list">' + customListMarkup() + '</div>';

      var nameInput = builder.querySelector('[data-custom-name]');
      if (nameInput && !editingId) nameInput.focus();
    }

    function showBuilder() {
      browse.hidden = true;
      builder.hidden = false;
      renderBuilder();
      if (modalBody) modalBody.scrollTop = 0;
    }

    function showList() {
      editingId = '';
      pendingDelete = '';
      draft = null;
      builder.hidden = true;
      browse.hidden = false;
      if (modalBody) modalBody.scrollTop = 0;
      refreshChips();
      refreshList();
    }

    function startCreate() {
      editingId = '';
      pendingDelete = '';
      startDraft(null);
      showBuilder();
    }

    function startEdit(id) {
      var ex = S.customExerciseById(id);
      if (!ex) return;
      editingId = id;
      pendingDelete = '';
      startDraft(ex);
      showBuilder();
    }

    var body = '<div data-picker-browse>' +
        '<div class="picker-head">' +
          '<p class="help">' + (mode === 'swap' ? 'Same muscle first, then closest sub-muscle and movement pattern.' : 'Only movements available with your selected equipment are shown.') + '</p>' +
          '<button class="btn btn-outline btn-sm" type="button" data-picker-create>' + icon('plus', 'icon-sm') + ' Create custom exercise</button>' +
        '</div>' +
        '<div class="picker-toolbar">' +
          '<input class="input" type="search" placeholder="Search movements…" data-picker-search aria-label="Search exercises">' +
          (mode === 'add'
            ? '<select class="select" data-picker-muscle aria-label="Filter by muscle"><option value="all">All muscles</option>' + availableMuscles.map(function (m) {
                return '<option value="' + esc(m.id) + '">' + esc(m.name) + '</option>';
              }).join('') + '</select>'
            : '<span class="tag">' + esc(D.muscleName(current.muscle)) + '</span>') +
        '</div>' +
        '<div class="picker-chips" data-picker-chips hidden></div>' +
        '<div class="picker-list" data-picker-list>' + listMarkup() + '</div>' +
      '</div>' +
      '<div class="picker-builder" data-picker-builder hidden></div>';

    UI.openModal({
      title: mode === 'swap' ? 'Swap exercise' : 'Add exercise',
      subtitle: mode === 'swap'
        ? 'Exact sub-muscle matches are ranked first, followed by similar movement patterns.'
        : 'Filter by muscle group and anatomical target, or create your own movement.',
      size: 'md',
      body: body,
      footer: '<button class="btn btn-ghost" type="button" data-picker-cancel>Cancel</button>',
      onMount: function (modal) {
        search = modal.querySelector('[data-picker-search]');
        muscleSelect = modal.querySelector('[data-picker-muscle]');
        browse = modal.querySelector('[data-picker-browse]');
        builder = modal.querySelector('[data-picker-builder]');
        chips = modal.querySelector('[data-picker-chips]');
        list = modal.querySelector('[data-picker-list]');
        modalBody = modal.querySelector('.modal-body');
        refreshChips();

        search.addEventListener('input', function () {
          query = search.value.trim().toLowerCase();
          refreshList();
        });

        if (muscleSelect) {
          muscleSelect.addEventListener('change', function () {
            muscleFilter = muscleSelect.value;
            targetFilter = 'all';
            refreshChips();
            refreshList();
          });
        }

        modal.querySelector('[data-picker-cancel]').addEventListener('click', function () { UI.closeModal(); });

        modal.addEventListener('click', function (event) {
          var createBtn = event.target.closest('[data-picker-create]');
          if (createBtn) {
            startCreate();
            return;
          }
          var targetBtn = event.target.closest('[data-picker-target]');
          if (targetBtn) {
            targetFilter = targetBtn.getAttribute('data-picker-target');
            refreshChips();
            refreshList();
            return;
          }
          if (event.target.closest('[data-picker-builder-cancel]')) {
            showList();
            return;
          }
          var editBtn = event.target.closest('[data-picker-custom-edit]');
          if (editBtn) {
            startEdit(editBtn.getAttribute('data-picker-custom-edit'));
            return;
          }
          var deleteBtn = event.target.closest('[data-picker-custom-delete]');
          if (deleteBtn) {
            pendingDelete = deleteBtn.getAttribute('data-picker-custom-delete');
            renderBuilder();
            return;
          }
          if (event.target.closest('[data-picker-custom-cancel-delete]')) {
            pendingDelete = '';
            renderBuilder();
            return;
          }
          var confirmBtn = event.target.closest('[data-picker-custom-confirm]');
          if (confirmBtn) {
            var deleteId = confirmBtn.getAttribute('data-picker-custom-confirm');
            S.deleteCustomExercise(deleteId);
            refreshAllowed();
            pendingDelete = '';
            if (editingId === deleteId) {
              editingId = '';
              startDraft(null);
            }
            renderBuilder();
            if (FC.app) FC.app.refresh();
            UI.toast('Custom exercise deleted.', 'good');
            return;
          }
          var secondaryBtn = event.target.closest('[data-picker-secondary]');
          if (secondaryBtn) {
            var subId = secondaryBtn.getAttribute('data-picker-secondary');
            var at = draft.secondaryMuscles.indexOf(subId);
            if (at > -1) draft.secondaryMuscles.splice(at, 1);
            else draft.secondaryMuscles.push(subId);
            var active = draft.secondaryMuscles.indexOf(subId) > -1;
            secondaryBtn.classList.toggle('is-active', active);
            secondaryBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
          }
        });

        modal.addEventListener('input', function (event) {
          if (event.target.matches('[data-custom-name]') && draft) draft.name = event.target.value;
        });

        modal.addEventListener('change', function (event) {
          if (!draft) return;
          if (event.target.matches('[data-custom-parent]')) {
            draft.parent = event.target.value;
            var subs = D.subMusclesFor(draft.parent);
            draft.primary = subs[0] ? subs[0].id : '';
            draft.secondaryMuscles = draft.secondaryMuscles.filter(function (id) { return id !== draft.primary; });
            renderBuilder();
          } else if (event.target.matches('[data-custom-primary]')) {
            draft.primary = event.target.value;
            draft.secondaryMuscles = draft.secondaryMuscles.filter(function (id) { return id !== draft.primary; });
            renderBuilder();
          } else if (event.target.matches('[data-custom-equip]')) {
            draft.equip = event.target.value;
          } else if (event.target.matches('[data-custom-type]')) {
            draft.type = event.target.value;
          }
        });

        modal.addEventListener('submit', function (event) {
          if (!event.target.matches('[data-custom-form]')) return;
          event.preventDefault();
          if (!draft) return;
          var name = draft.name.trim();
          var error = modal.querySelector('[data-custom-error]');
          if (!name) {
            if (error) error.textContent = 'Give the exercise a name.';
            return;
          }
          var payload = {
            name: name,
            muscle: draft.parent,
            primaryTarget: draft.primary,
            secondaryMuscles: draft.secondaryMuscles.slice(),
            equip: draft.equip,
            type: draft.type
          };
          var wasEditing = !!editingId;
          var saved = editingId
            ? S.updateCustomExercise(editingId, payload)
            : S.addCustomExercise(payload);
          if (!saved) {
            if (error) error.textContent = 'Could not save that exercise. Check the name and target.';
            return;
          }
          editingId = '';
          pendingDelete = '';
          refreshAllowed();
          query = saved.name.toLowerCase();
          if (search) search.value = saved.name;
          muscleFilter = saved.muscle;
          if (muscleSelect) muscleSelect.value = saved.muscle;
          targetFilter = 'all';
          showList();
          if (FC.app) FC.app.refresh();
          UI.toast(wasEditing ? 'Custom exercise updated.' : saved.name + ' saved.', 'good');
        });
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
    ex.primaryTarget = lib.primaryTarget;
    ex.secondaryMuscles = (lib.secondaryMuscles || []).slice();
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
      primaryTarget: lib.primaryTarget,
      secondaryMuscles: (lib.secondaryMuscles || []).slice(),
      sets: prescription.sets,
      repMin: prescription.repMin,
      repMax: prescription.repMax,
      rir: prescription.rir,
      rest: prescription.rest,
      priority: false,
      supersetNext: false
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
