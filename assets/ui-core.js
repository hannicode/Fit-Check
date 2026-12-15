/* FitCheck — shared UI primitives: modals, toasts, formatting, telemetry marks. */
(function () {
  'use strict';

  var FC = window.FC = window.FC || {};
  var D = FC.data;
  var S = FC.store;
  var UI = FC.ui = FC.ui || {};

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function icon(name, cls) {
    return '<svg class="icon ' + (cls || '') + '" aria-hidden="true"><use href="#i-' + name + '"></use></svg>';
  }

  function fmtSets(n) {
    var value = Math.round(n * 10) / 10;
    return Number.isInteger(value) ? String(value) : value.toFixed(1);
  }

  function fmtRest(seconds) {
    var s = Math.max(0, Math.round(seconds || 0));
    if (!s) return '—';
    var m = Math.floor(s / 60);
    var rest = s % 60;
    if (m === 0) return rest + 's';
    return m + ':' + String(rest).padStart(2, '0');
  }

  function fmtDuration(seconds) {
    var s = Math.max(0, Math.round(seconds || 0));
    if (!s) return '—';
    var h = Math.floor(s / 3600);
    var m = Math.round((s % 3600) / 60);
    if (h > 0) return h + 'h ' + m + 'm';
    return Math.max(1, m) + 'm';
  }

  function fmtClock(seconds) {
    var s = Math.max(0, Math.round(seconds || 0));
    var h = Math.floor(s / 3600);
    var m = Math.floor((s % 3600) / 60);
    var sec = s % 60;
    if (h > 0) return h + ':' + String(m).padStart(2, '0') + ':' + String(sec).padStart(2, '0');
    return m + ':' + String(sec).padStart(2, '0');
  }

  function fmtDate(iso, withYear) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: withYear ? 'numeric' : undefined
    });
  }

  function fmtDateShort(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  function timeAgo(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    var diff = Math.floor((Date.now() - d.getTime()) / 1000);
    if (diff < 60) return 'just now';
    if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
    if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
    if (diff < 604800) return Math.floor(diff / 86400) + 'd ago';
    return fmtDateShort(iso);
  }

  function levelName(id) {
    var row = D.LEVELS.filter(function (l) { return l.id === id; })[0];
    return row ? row.name : 'Beginner';
  }

  function equipmentShort(id) {
    var row = D.EQUIPMENT.filter(function (e) { return e.id === id; })[0];
    return row ? row.short : 'Full Gym';
  }

  function goalName(id) { return D.goalById(id).name; }

  function zoneBadge(zone) {
    var label = zone.id === 'target' ? 'Target' : zone.label;
    return '<span class="zone-badge ' + zone.id + '" title="' + (zone.id === 'target' ? 'Inside the target hypertrophy zone' : zone.id === 'high' ? 'Above target range' : 'Below target range') + '">' + esc(label) + '</span>';
  }

  function volumeScale(volume) {
    var max = 30;
    volume.forEach(function (row) { if (row.total > max) max = row.total; });
    return Math.max(30, Math.ceil(max / 5) * 5);
  }

  function volumeSubMarkup(row) {
    var subs = row.subMuscles || [];
    if (!subs.length) return '';
    var max = subs.reduce(function (m, sub) { return Math.max(m, sub.total); }, 1);
    var rows = subs.map(function (sub) {
      var pct = Math.min(100, (sub.total / max) * 100);
      return '<div class="volume-sub-row' + (sub.zero ? ' is-zero' : '') + '">' +
        '<span class="volume-sub-name">' + esc(sub.name) + '</span>' +
        '<div class="volume-sub-track" aria-hidden="true"><span style="width:' + pct.toFixed(1) + '%"></span></div>' +
        '<span class="volume-sub-value mono">' + (sub.zero ? '0' : fmtSets(sub.total)) + ' <span>sets</span></span>' +
      '</div>';
    }).join('');
    return '<div class="volume-sub" hidden><div class="volume-sub-inner">' +
      '<div class="volume-sub-head"><span>Sub-muscle breakdown</span><span class="mono">sets / wk</span></div>' +
      rows +
    '</div></div>';
  }

  function volumeToggleName(name) {
    return '<span class="vol-name">' + esc(name) + '</span>';
  }

  function volumeMarkup(volume, options) {
    var opts = options || {};
    var scale = volumeScale(volume);
    return volume.map(function (row) {
      var fill = Math.min(100, Math.max(0, (row.total / scale) * 100));
      var label = D.MUSCLE_MAP[row.id] ? D.MUSCLE_MAP[row.id] : { min: 8, max: 20 };
      var left = Math.min(100, (label.min / scale) * 100);
      var width = Math.max(1, ((label.max - label.min) / scale) * 100);
      return '<div class="volume-item">' +
        '<button class="volume-row volume-row-toggle" type="button" data-action="toggle-volume" data-muscle="' + esc(row.id) + '" aria-expanded="false" aria-label="' + esc('Expand ' + row.name + ' sub-muscle breakdown') + '">' +
          volumeToggleName(row.name) +
          '<div class="vol-track" role="img" aria-label="' + esc(row.name + ': ' + fmtSets(row.total) + ' sets per week, ' + row.zone.label + ' zone') + '">' +
            '<span class="vol-zone" style="left:' + left.toFixed(1) + '%;width:' + width.toFixed(1) + '%"></span>' +
            '<span class="vol-fill' + (row.zone.id === 'low' ? ' is-low' : row.zone.id === 'high' ? ' is-high' : '') + '" style="width:' + fill.toFixed(1) + '%"></span>' +
          '</div>' +
          '<div class="vol-end">' +
            '<span class="vol-value">' + fmtSets(row.total) + ' <span>/ ' + label.max + '</span></span>' +
            (opts.badges === false ? '' : zoneBadge(row.zone)) +
          '</div>' +
        '</button>' +
        volumeSubMarkup(row) +
      '</div>';
    }).join('');
  }

  function miniVolumeMarkup(volume) {
    var scale = volumeScale(volume);
    return volume.map(function (row) {
      var fill = Math.min(100, Math.max(0, (row.total / scale) * 100));
      return '<div class="volume-item">' +
        '<button class="mini-vol-row volume-row-toggle" type="button" data-action="toggle-volume" data-muscle="' + esc(row.id) + '" aria-expanded="false" aria-label="' + esc('Expand ' + row.name + ' sub-muscle breakdown') + '">' +
          volumeToggleName(row.name) +
          '<div class="vol-track" title="' + esc(fmtSets(row.total) + ' sets/week · ' + row.zone.label) + '">' +
            '<span class="vol-fill' + (row.zone.id === 'low' ? ' is-low' : row.zone.id === 'high' ? ' is-high' : '') + '" style="width:' + fill.toFixed(1) + '%"></span>' +
          '</div>' +
          '<span class="vol-value">' + fmtSets(row.total) + '</span>' +
        '</button>' +
        volumeSubMarkup(row) +
      '</div>';
    }).join('');
  }

  function weekVolumeMarkup(volume) {
    var scale = Math.max(20, volume.reduce(function (max, row) { return Math.max(max, row.total); }, 0));
    return volume.map(function (row) {
      var pct = Math.min(100, row.total / scale * 100);
      return '<div class="volume-item">' +
        '<button class="week-vol-row volume-row-toggle" type="button" data-action="toggle-volume" data-muscle="' + esc(row.id) + '" aria-expanded="false" aria-label="' + esc('Expand ' + row.name + ' sub-muscle breakdown') + '">' +
          '<span class="week-vol-name">' + esc(D.muscleName(row.id)) + '</span>' +
          '<div class="vol-track week-vol-track"><span class="vol-fill" style="width:' + pct.toFixed(1) + '%"></span></div>' +
          '<span class="week-vol-value mono">' + fmtSets(row.total) + '</span>' +
          '<span class="zone-dot z-' + row.zone.id + '" aria-hidden="true"></span>' +
        '</button>' +
        volumeSubMarkup(row) +
      '</div>';
    }).join('');
  }

  function nutritionOutputHTML(profile, id) {
    var n = S.nutrition(profile);
    return '<div class="nutrition-output" data-nutrition-output="' + esc(id || '') + '">' +
      '<div><div class="label">Protein</div><div class="value">' + n.protein + ' g</div></div>' +
      '<div><div class="label">Calories</div><div class="value">' + n.calories.toLocaleString('en-US') + '</div></div>' +
      '<div><div class="label">Carbs</div><div class="value">' + n.carbs + ' g</div></div>' +
      '<div><div class="label">Fats</div><div class="value">' + n.fat + ' g</div></div>' +
    '</div>' +
    '<div class="nutrition-meta" data-nutrition-meta="' + esc(id || '') + '">' +
      'BMR ' + n.bmr.toLocaleString('en-US') + ' · TDEE ' + n.tdee.toLocaleString('en-US') +
      ' · activity ' + n.activity.toFixed(3).replace(/0+$/, '').replace(/\.$/, '') + '×' +
      ' · ' + n.proteinLb.toFixed(2).replace(/0$/, '') + ' g/lb protein' +
    '</div>';
  }

  function heightParts(heightCm) {
    var totalInches = (heightCm || 175) / 2.54;
    var feet = Math.floor(totalInches / 12);
    var inches = Math.round(totalInches - feet * 12);
    if (inches >= 12) { feet += 1; inches = 0; }
    return { feet: feet, inches: inches };
  }

  function bioSeg(kind, value, options) {
    return '<div class="units-seg bio-seg" role="group" aria-label="' + esc(kind === 'weight' ? 'Bodyweight units' : 'Height units') + '">' +
      options.map(function (unit) {
        var label = kind === 'weight' && unit === 'lb' ? 'lbs' : unit;
        return '<button type="button" data-action="bio-unit" data-bio-kind="' + esc(kind) + '" data-bio-unit="' + esc(unit) + '" aria-pressed="' + (value === unit ? 'true' : 'false') + '">' + esc(label) + '</button>';
      }).join('') +
    '</div>';
  }

  function biometricsHTML(profile, opts) {
    var p = profile || {};
    var o = opts || {};
    var source = o.source || 'default';
    var weightUnit = o.weightUnit === 'lb' ? 'lb' : 'kg';
    var heightUnit = o.heightUnit === 'ft' ? 'ft' : 'cm';
    var height = Math.round(S.num(p.heightCm, 175));
    var parts = heightParts(height);
    var bodyweight = S.toDisplayWeight(S.num(p.bodyweightKg, 75), weightUnit);
    var age = Math.round(S.num(p.age, 25));
    var sex = p.sex === 'female' ? 'female' : 'male';
    var id = 'bio-' + source;

    var heightInputs;
    if (heightUnit === 'ft') {
      heightInputs = '<div class="bio-split">' +
        '<label class="bio-mini" for="' + id + '-ft"><input class="input num" id="' + id + '-ft" type="number" min="3" max="8" step="1" inputmode="numeric" value="' + esc(parts.feet) + '" data-bio-field="heightFt" aria-label="Height feet"><span>ft</span></label>' +
        '<label class="bio-mini" for="' + id + '-in"><input class="input num" id="' + id + '-in" type="number" min="0" max="11" step="0.5" inputmode="decimal" value="' + esc(parts.inches) + '" data-bio-field="heightIn" aria-label="Height inches"><span>in</span></label>' +
      '</div>';
    } else {
      heightInputs = '<div class="bio-value">' +
        '<input class="input num" id="' + id + '-height" type="number" min="120" max="250" step="1" inputmode="numeric" value="' + esc(height) + '" data-bio-field="heightCm" aria-label="Height in centimetres">' +
        '<span class="bio-suffix">cm</span>' +
      '</div>';
    }

    return '<div class="bio-grid' + (o.layout === 'stack' ? ' is-stack' : '') + '" data-bio-source="' + esc(source) + '">' +
      '<div class="bio-cell">' +
        '<label class="bio-label" for="' + id + '-bodyweight">Bodyweight</label>' +
        '<div class="bio-control">' +
          '<div class="bio-value"><input class="input num" id="' + id + '-bodyweight" type="number" min="1" step="0.1" inputmode="decimal" value="' + esc(bodyweight) + '" data-bio-field="bodyweight" aria-label="Bodyweight"></div>' +
          bioSeg('weight', weightUnit, ['kg', 'lb']) +
        '</div>' +
      '</div>' +
      '<div class="bio-cell">' +
        '<span class="bio-label">Height</span>' +
        '<div class="bio-control">' +
          heightInputs +
          bioSeg('height', heightUnit, ['cm', 'ft']) +
        '</div>' +
      '</div>' +
      '<div class="bio-cell">' +
        '<label class="bio-label" for="' + id + '-age">Age</label>' +
        '<div class="bio-control">' +
          '<div class="bio-value"><input class="input num" id="' + id + '-age" type="number" min="14" max="90" step="1" inputmode="numeric" value="' + esc(age) + '" data-bio-field="age" aria-label="Age"></div>' +
          '<span class="bio-suffix">yrs</span>' +
        '</div>' +
      '</div>' +
      '<div class="bio-cell">' +
        '<span class="bio-label">Sex</span>' +
        '<div class="units-seg bio-sex" role="group" aria-label="Sex for BMR baseline">' +
          '<button type="button" data-action="bio-sex" data-bio-sex="male" aria-pressed="' + (sex === 'male' ? 'true' : 'false') + '">Male</button>' +
          '<button type="button" data-action="bio-sex" data-bio-sex="female" aria-pressed="' + (sex === 'female' ? 'true' : 'false') + '">Female</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function estimateMinutes(day, deload) {
    if (!day || !day.exercises) return 0;
    var seconds = 480;
    day.exercises.forEach(function (ex) {
      var sets = deload ? S.deloadSets(ex.sets) : ex.sets;
      seconds += sets * (28 + (ex.rest || 0));
    });
    return Math.max(15, Math.round(seconds / 60));
  }

  function daySets(day, deload) {
    return (day.exercises || []).reduce(function (sum, ex) {
      return sum + (deload ? S.deloadSets(ex.sets) : (ex.sets || 0));
    }, 0);
  }

  function defaultPrescription(exercise, profile) {
    var goal = D.goalById(profile.goal);
    var compound = exercise.type === 'compound';
    var reps = compound ? [8, 12] : [10, 15];
    var rest = compound ? 120 : 60;
    var rir = compound ? goal.rir : Math.max(1, goal.rir - 1);
    var sets = profile.level === 'experienced' ? (compound ? 4 : 3) : (compound ? 3 : 2);

    if (goal.id === 'strength' && compound) {
      reps = [4, 6];
      rest = 180;
      rir = 1;
    } else if (goal.id === 'lose') {
      reps = compound ? [10, 15] : [12, 18];
      rest = 75;
      rir = 2;
    }

    return { sets: sets, repMin: reps[0], repMax: reps[1], rir: rir, rest: rest };
  }

  function compactNumber(n) {
    if (n >= 1000000) return (n / 1000000).toFixed(1).replace(/\.0$/, '') + 'm';
    if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
    return String(Math.round(n));
  }

  function chartMarkup(series) {
    var units = S.get().settings.units;
    var values = series.map(function (w) { return units === 'lb' ? w.volume * 2.2046226218 : w.volume; });
    var max = Math.max(1, Math.max.apply(null, values));
    return '<div class="bar-chart" role="img" aria-label="Weekly training volume for the last ' + series.length + ' weeks">' +
      series.map(function (week, i) {
        var value = values[i];
        var height = value > 0 ? Math.max(3, Math.round((value / max) * 130)) : 2;
        return '<div class="bar-col" title="' + esc(week.label + ': ' + Math.round(value).toLocaleString('en-US') + ' ' + (units === 'lb' ? 'lb' : 'kg') + ' across ' + week.sessions + ' sessions') + '">' +
          '<span class="bar-value">' + (value > 0 ? compactNumber(value) : '—') + '</span>' +
          '<div class="bar' + (value > 0 ? '' : ' is-empty') + '" style="height:' + height + 'px"></div>' +
          '<span class="bar-label">' + esc(week.label) + '</span>' +
        '</div>';
      }).join('') +
    '</div>';
  }

  /* ------------------------------------------------------------------------
     Modal system
     ------------------------------------------------------------------------ */
  var modalState = { open: false, previousFocus: null, onClose: null, keyHandler: null };

  function focusable(root) {
    return Array.prototype.slice.call(root.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )).filter(function (el) { return el.offsetParent !== null || el === document.activeElement; });
  }

  function closeModal(skipCallback) {
    if (!modalState.open) return;
    var root = document.getElementById('modal-root');
    var callback = modalState.onClose;
    if (modalState.keyHandler) document.removeEventListener('keydown', modalState.keyHandler);
    root.innerHTML = '';
    document.body.classList.remove('modal-open');
    modalState.open = false;
    modalState.keyHandler = null;
    modalState.onClose = null;
    if (modalState.previousFocus && document.contains(modalState.previousFocus)) {
      try { modalState.previousFocus.focus({ preventScroll: true }); } catch (err) { /* noop */ }
    }
    modalState.previousFocus = null;
    if (!skipCallback && typeof callback === 'function') callback();
  }

  function openModal(options) {
    if (modalState.open) closeModal(true);
    var opts = options || {};
    var root = document.getElementById('modal-root');
    modalState.previousFocus = document.activeElement;
    var sizes = { sm: 'modal-sm', md: 'modal-md', lg: 'modal-lg' };
    var sizeClass = sizes[opts.size] || '';
    var extraClass = opts.className ? ' ' + opts.className : '';
    var footer = opts.footer ? '<div class="modal-foot">' + opts.footer + '</div>' : '';
    root.innerHTML = '<div class="modal-backdrop" data-modal-backdrop>' +
      '<section class="modal ' + sizeClass + extraClass + '" role="dialog" aria-modal="true" aria-labelledby="modal-title" tabindex="-1">' +
        '<header class="modal-head">' +
          '<div class="modal-head-copy">' +
            '<h2 class="modal-title" id="modal-title">' + esc(opts.title || '') + '</h2>' +
            (opts.subtitle ? '<p class="modal-sub">' + esc(opts.subtitle) + '</p>' : '') +
          '</div>' +
          '<button class="modal-close" type="button" aria-label="Close dialog" data-modal-close>' + icon('x') + '</button>' +
        '</header>' +
        '<div class="modal-body ' + (opts.bodyClass || '') + '">' + (opts.body || '') + '</div>' +
        footer +
      '</section>' +
    '</div>';

    document.body.classList.add('modal-open');
    modalState.open = true;
    modalState.onClose = opts.onClose || null;

    var modal = root.querySelector('.modal');
    var backdrop = root.querySelector('[data-modal-backdrop]');
    root.querySelector('[data-modal-close]').addEventListener('click', function () { closeModal(); });
    backdrop.addEventListener('mousedown', function (e) {
      if (e.target === backdrop) closeModal();
    });

    modalState.keyHandler = function (e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeModal();
        return;
      }
      if (e.key === 'Tab') {
        var items = focusable(modal);
        if (!items.length) { e.preventDefault(); modal.focus(); return; }
        var first = items[0];
        var last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', modalState.keyHandler);

    if (typeof opts.onMount === 'function') opts.onMount(modal, root);

    var auto = modal.querySelector('[data-autofocus]') || focusable(modal)[0] || modal;
    try { auto.focus({ preventScroll: true }); } catch (err) { auto.focus(); }
    return { close: closeModal };
  }

  function confirm(options) {
    var opts = options || {};
    openModal({
      title: opts.title || 'Are you sure?',
      subtitle: opts.subtitle || '',
      size: 'sm',
      body: '<p class="ink-2" style="font-size:.875rem;line-height:1.6">' + esc(opts.message || '') + '</p>',
      footer: '<button class="btn btn-ghost" type="button" data-autofocus data-confirm-cancel>Cancel</button>' +
        '<button class="btn ' + (opts.danger ? 'btn-danger' : 'btn-primary') + '" type="button" data-confirm-ok>' + esc(opts.confirmLabel || 'Confirm') + '</button>',
      onMount: function (modal, root) {
        root.querySelector('[data-confirm-cancel]').addEventListener('click', function () { closeModal(); });
        root.querySelector('[data-confirm-ok]').addEventListener('click', function () {
          closeModal();
          if (typeof opts.onConfirm === 'function') opts.onConfirm();
        });
      },
      onClose: opts.onClose || null
    });
  }

  /* ------------------------------------------------------------------------
     Toasts & chrome
     ------------------------------------------------------------------------ */
  function toast(message, type) {
    var region = document.getElementById('toast-region');
    if (!region) return;
    while (region.children.length >= 4) region.removeChild(region.firstChild);
    var el = document.createElement('div');
    el.className = 'toast' + (type === 'good' ? ' is-good' : type === 'bad' ? ' is-bad' : '');
    el.innerHTML = icon(type === 'bad' ? 'x' : type === 'good' ? 'check' : 'dots') + '<span>' + esc(message) + '</span>';
    region.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 4600);
  }

  function syncChrome(view) {
    var state = S.get();
    var nav = document.getElementById('main-nav');
    var dock = document.getElementById('mobile-dock');
    var newBtn = document.getElementById('new-program-btn');
    if (nav) nav.hidden = !state.program;
    if (dock) dock.hidden = !state.program;
    if (newBtn) newBtn.hidden = !state.program;
    document.querySelectorAll('.nav-btn, .dock-btn').forEach(function (btn) {
      var active = btn.getAttribute('data-view') === view;
      btn.classList.toggle('is-active', active);
      if (active) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
    var theme = D.themeById(state.settings.theme);
    var label = document.getElementById('theme-label');
    if (label) label.textContent = theme.short || theme.name.split(' ')[0];
    document.querySelectorAll('.unit-btn').forEach(function (btn) {
      var active = btn.getAttribute('data-units') === state.settings.units;
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    var footer = document.getElementById('site-footer');
    if (footer) footer.hidden = !state.program && view === 'landing' ? false : false;
  }

  function setThemeUI(themeId) {
    S.setTheme(themeId);
    var theme = D.themeById(themeId);
    document.querySelectorAll('[data-theme-card]').forEach(function (card) {
      var selected = card.getAttribute('data-theme-card') === theme.id;
      card.classList.toggle('is-selected', selected);
      card.setAttribute('aria-pressed', selected ? 'true' : 'false');
    });
    var modeLabel = document.querySelector('[data-theme-mode]');
    if (modeLabel) modeLabel.textContent = theme.mode + ' · ' + theme.name;
    syncChrome(FC.app && FC.app.currentView ? FC.app.currentView() : '');
  }

  UI.esc = esc;
  UI.icon = icon;
  UI.fmtSets = fmtSets;
  UI.fmtRest = fmtRest;
  UI.fmtDuration = fmtDuration;
  UI.fmtClock = fmtClock;
  UI.fmtDate = fmtDate;
  UI.fmtDateShort = fmtDateShort;
  UI.timeAgo = timeAgo;
  UI.levelName = levelName;
  UI.equipmentShort = equipmentShort;
  UI.goalName = goalName;
  UI.zoneBadge = zoneBadge;
  UI.volumeMarkup = volumeMarkup;
  UI.miniVolumeMarkup = miniVolumeMarkup;
  UI.weekVolumeMarkup = weekVolumeMarkup;
  UI.volumeScale = volumeScale;
  UI.nutritionOutputHTML = nutritionOutputHTML;
  UI.biometricsHTML = biometricsHTML;
  UI.estimateMinutes = estimateMinutes;
  UI.daySets = daySets;
  UI.defaultPrescription = defaultPrescription;
  UI.chartMarkup = chartMarkup;
  UI.compactNumber = compactNumber;
  UI.openModal = openModal;
  UI.closeModal = closeModal;
  UI.confirm = confirm;
  UI.toast = toast;
  UI.syncChrome = syncChrome;
  UI.setThemeUI = setThemeUI;
})();
