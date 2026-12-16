/* FitCheck — local state, derived volume, progression math and backup. */
(function () {
  'use strict';

  var FC = window.FC = window.FC || {};
  var D = FC.data;
  var KEY = 'fitcheck.state.v1';
  var DRAFT_KEY = 'activeWorkoutDraft';
  var LB = 2.2046226218;
  var DELOAD_SET_FACTOR = 0.7;
  var DELOAD_LOAD_FACTOR = 0.9;

  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }

  function storageRead(key) {
    try { return localStorage.getItem(key); } catch (err) { return null; }
  }

  function storageWrite(key, value) {
    try { localStorage.setItem(key, value); return true; } catch (err) { return false; }
  }

  function storageRemove(key) {
    try { localStorage.removeItem(key); } catch (err) { /* noop */ }
  }

  function num(value, fallback) {
    var n;
    if (typeof value === 'number') n = value;
    else n = parseFloat(String(value == null ? '' : value).replace(',', '.'));
    return isFinite(n) ? n : fallback;
  }

  function clamp(value, min, max) {
    var n = num(value, min);
    return Math.min(max, Math.max(min, n));
  }

  function round(value, decimals) {
    var n = num(value, 0);
    var factor = Math.pow(10, decimals == null ? 1 : decimals);
    return Math.round(n * factor) / factor;
  }

  function defaultState() {
    return {
      version: 1,
      onboarded: false,
      createdAt: new Date().toISOString(),
      profile: {
        name: '',
        level: 'beginner',
        days: 3,
        equipment: 'gym',
        goal: 'muscle',
        priority: '',
        bodyweightKg: 75,
        heightCm: 175,
        age: 25,
        sex: 'male'
      },
      settings: {
        theme: 'obsidian',
        units: 'kg',
        chartExerciseId: '',
        deload: false
      },
      program: null,
      workoutHistory: [],
      activeSession: null,
      exerciseNotes: {},
      bodyweightLog: [],
      customExercises: []
    };
  }

  var CUSTOM_EQUIPMENT = ['barbell', 'dumbbell', 'cable', 'machine', 'bodyweight'];

  function sanitizeCustomExercises(rawList) {
    if (!Array.isArray(rawList)) return [];
    var seen = {};
    var list = [];
    rawList.forEach(function (raw) {
      if (!raw || typeof raw !== 'object') return;
      var name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 80) : '';
      if (!name) return;
      var muscle = D.MUSCLE_MAP[raw.muscle] ? raw.muscle : 'chest';
      var subs = D.subMusclesFor(muscle);
      var primaryTarget = subs.some(function (sub) { return sub.id === raw.primaryTarget; })
        ? raw.primaryTarget
        : (subs[0] ? subs[0].id : '');
      if (!primaryTarget) return;
      var secondaryMuscles = [];
      (Array.isArray(raw.secondaryMuscles) ? raw.secondaryMuscles : []).forEach(function (id) {
        var sub = D.subMuscleById(id);
        if (!sub || sub.id === primaryTarget || secondaryMuscles.indexOf(sub.id) > -1) return;
        secondaryMuscles.push(sub.id);
      });
      var secondary = [];
      secondaryMuscles.forEach(function (id) {
        var parent = D.subMuscleParent(id);
        if (parent && parent !== muscle && secondary.indexOf(parent) === -1) secondary.push(parent);
      });
      var id = typeof raw.id === 'string' && /^custom-[a-z0-9-]+$/i.test(raw.id) && !seen[raw.id]
        ? raw.id
        : uid('custom');
      seen[id] = true;
      list.push({
        id: id,
        name: name,
        muscle: muscle,
        primaryTarget: primaryTarget,
        secondaryMuscles: secondaryMuscles,
        secondary: secondary,
        equip: CUSTOM_EQUIPMENT.indexOf(raw.equip) > -1 ? raw.equip : 'dumbbell',
        pattern: 'custom',
        type: raw.type === 'isolation' ? 'isolation' : 'compound',
        note: typeof raw.note === 'string' ? raw.note.trim().slice(0, 160) : '',
        custom: true
      });
    });
    return list;
  }

  function applyExerciseSnapshot(target, source) {
    target.name = source.name;
    target.muscle = source.muscle;
    target.secondary = (source.secondary || []).slice();
    target.primaryTarget = source.primaryTarget;
    target.secondaryMuscles = (source.secondaryMuscles || []).slice();
  }

  var BARBELL_IDS = {
    'bb-bench': 1,
    'incline-bb': 1,
    'bb-row': 1,
    'bb-curl': 1,
    'back-squat': 1,
    'front-squat': 1,
    'bb-rdl': 1,
    'hip-thrust': 1,
    'ohp-bb': 1,
    'close-grip-bench': 1,
    'good-morning': 1,
    'tbar-row': 1,
    'rack-pull': 1,
    'deadlift': 1
  };

  var PLATES = {
    kg: { bar: 20, sizes: [25, 20, 15, 10, 5, 2.5, 1.25] },
    lb: { bar: 45, sizes: [45, 35, 25, 10, 5, 2.5] }
  };

  function dateKey(value) {
    if (typeof value === 'string') {
      var m = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (m) return m[1] + '-' + m[2] + '-' + m[3];
    }
    var d = new Date(value);
    if (!isFinite(d.getTime())) return '';
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function targetFields(rawEntry, lib, muscle, preferRaw) {
    var subs = D.subMusclesFor(muscle);
    var fallback = subs[0] ? subs[0].id : '';
    var rawTarget = rawEntry.primaryTarget;
    var primaryTarget;
    if (preferRaw && D.subMuscleById(rawTarget) && D.subMuscleParent(rawTarget) === muscle) {
      primaryTarget = rawTarget;
    } else if (lib && lib.primaryTarget) {
      primaryTarget = lib.primaryTarget;
    } else {
      primaryTarget = rawTarget;
    }
    if (!D.subMuscleById(primaryTarget) || D.subMuscleParent(primaryTarget) !== muscle) primaryTarget = fallback;
    var secondarySource;
    if (preferRaw && Array.isArray(rawEntry.secondaryMuscles)) {
      secondarySource = rawEntry.secondaryMuscles;
    } else if (lib && Array.isArray(lib.secondaryMuscles)) {
      secondarySource = lib.secondaryMuscles;
    } else {
      secondarySource = Array.isArray(rawEntry.secondaryMuscles) ? rawEntry.secondaryMuscles : [];
    }
    var secondaryMuscles = secondarySource.slice().filter(function (id) {
      return D.subMuscleById(id) && id !== primaryTarget;
    });
    return { primaryTarget: primaryTarget, secondaryMuscles: secondaryMuscles };
  }

  function sanitizeProgram(raw) {
    if (!raw || !Array.isArray(raw.days) || !raw.days.length) return null;
    var program = {
      id: typeof raw.id === 'string' ? raw.id : uid('program'),
      name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim().slice(0, 80) : 'My Program',
      splitId: typeof raw.splitId === 'string' ? raw.splitId : 'custom',
      splitName: typeof raw.splitName === 'string' ? raw.splitName.slice(0, 60) : 'Custom',
      createdAt: raw.createdAt || new Date().toISOString(),
      days: []
    };
    raw.days.forEach(function (rawDay, dayIndex) {
      if (!rawDay || !Array.isArray(rawDay.exercises)) return;
      var day = {
        id: typeof rawDay.id === 'string' ? rawDay.id : uid('day'),
        name: typeof rawDay.name === 'string' && rawDay.name.trim() ? rawDay.name.trim().slice(0, 60) : 'Day ' + (dayIndex + 1),
        focus: typeof rawDay.focus === 'string' ? rawDay.focus.slice(0, 90) : '',
        exercises: []
      };
      rawDay.exercises.forEach(function (rawEx) {
        if (!rawEx) return;
        var lib = D.exerciseById(rawEx.exerciseId);
        var muscle = lib ? lib.muscle : (D.MUSCLE_MAP[rawEx.muscle] ? rawEx.muscle : 'chest');
        var repMin = clamp(Math.round(num(rawEx.repMin, 8)), 1, 100);
        var repMax = clamp(Math.round(num(rawEx.repMax, 12)), repMin, 100);
        var secondary = lib ? lib.secondary : (Array.isArray(rawEx.secondary) ? rawEx.secondary.filter(function (m) { return !!D.MUSCLE_MAP[m]; }) : []);
        var targets = targetFields(rawEx, lib, muscle);
        day.exercises.push({
          id: typeof rawEx.id === 'string' ? rawEx.id : uid('ex'),
          exerciseId: lib ? lib.id : (typeof rawEx.exerciseId === 'string' ? rawEx.exerciseId : 'custom'),
          name: lib ? lib.name : (typeof rawEx.name === 'string' ? rawEx.name.slice(0, 80) : 'Exercise'),
          muscle: muscle,
          secondary: secondary,
          primaryTarget: targets.primaryTarget,
          secondaryMuscles: targets.secondaryMuscles,
          sets: clamp(Math.round(num(rawEx.sets, 3)), 1, 12),
          repMin: repMin,
          repMax: repMax,
          rir: clamp(Math.round(num(rawEx.rir, 2)), 0, 5),
          rest: clamp(Math.round(num(rawEx.rest, 90)), 0, 1200),
          priority: !!rawEx.priority,
          supersetNext: !!rawEx.supersetNext
        });
      });
      program.days.push(day);
    });
    return program.days.length ? program : null;
  }

  function sanitizeLog(raw) {
    if (!raw || !Array.isArray(raw.entries)) return null;
    var log = {
      id: typeof raw.id === 'string' ? raw.id : uid('log'),
      date: typeof raw.date === 'string' ? raw.date : new Date().toISOString(),
      dayId: typeof raw.dayId === 'string' ? raw.dayId : '',
      dayName: typeof raw.dayName === 'string' ? raw.dayName.slice(0, 60) : 'Session',
      startedAt: raw.startedAt || raw.date || new Date().toISOString(),
      finishedAt: raw.finishedAt || raw.date || new Date().toISOString(),
      durationSec: clamp(Math.round(num(raw.durationSec, 0)), 0, 86400),
      totalSets: 0,
      totalVolume: 0,
      prs: [],
      entries: []
    };
    raw.entries.forEach(function (rawEntry) {
      if (!rawEntry || !Array.isArray(rawEntry.sets)) return;
      var lib = D.exerciseById(rawEntry.exerciseId);
      var sets = [];
      rawEntry.sets.forEach(function (s) {
        if (!s) return;
        var reps = Math.round(num(s.reps, 0));
        var weightKg = Math.max(0, round(num(s.weightKg, 0), 2));
        if (reps <= 0) return;
        sets.push({
          weightKg: weightKg,
          reps: clamp(reps, 1, 100),
          rir: clamp(Math.round(num(s.rir, 0)), 0, 5),
          warmup: !!s.warmup
        });
      });
      if (!sets.length) return;
      var entryPrs = [];
      if (Array.isArray(rawEntry.prs)) {
        rawEntry.prs.forEach(function (pr) {
          if (!pr || typeof pr.label !== 'string') return;
          entryPrs.push({ label: pr.label.slice(0, 80), kind: pr.kind === 'weight' || pr.kind === 'reps' ? pr.kind : 'e1rm' });
        });
      }
      var logMuscle = D.MUSCLE_MAP[rawEntry.muscle] ? rawEntry.muscle : (lib ? lib.muscle : 'chest');
      var logTargets = targetFields(rawEntry, lib, logMuscle, true);
      log.entries.push({
        exerciseId: lib ? lib.id : (rawEntry.exerciseId || 'custom'),
        name: typeof rawEntry.name === 'string' && rawEntry.name.trim()
          ? rawEntry.name.trim().slice(0, 80)
          : (lib ? lib.name : 'Exercise'),
        muscle: logMuscle,
        secondary: Array.isArray(rawEntry.secondary)
          ? rawEntry.secondary.filter(function (m) { return !!D.MUSCLE_MAP[m]; })
          : (lib ? lib.secondary.slice() : []),
        primaryTarget: logTargets.primaryTarget,
        secondaryMuscles: logTargets.secondaryMuscles,
        note: typeof rawEntry.note === 'string' ? rawEntry.note.slice(0, 160) : '',
        sets: sets,
        prs: entryPrs
      });
    });
    if (!log.entries.length) return null;

    var derivedVolume = 0;
    var derivedSets = 0;
    log.entries.forEach(function (entry) {
      entry.sets.forEach(function (s) {
        if (s.warmup) return;
        derivedVolume += setVolume(s.weightKg, s.reps);
        derivedSets += 1;
      });
    });
    log.totalSets = derivedSets;
    log.totalVolume = Math.max(0, round(derivedVolume, 2));
    if (Array.isArray(raw.prs)) {
      raw.prs.forEach(function (pr) {
        if (!pr || typeof pr.label !== 'string') return;
        log.prs.push({
          exerciseId: typeof pr.exerciseId === 'string' ? pr.exerciseId : 'custom',
          name: typeof pr.name === 'string' ? pr.name.slice(0, 80) : 'Exercise',
          label: pr.label.slice(0, 80),
          kind: pr.kind === 'weight' || pr.kind === 'reps' ? pr.kind : 'e1rm'
        });
      });
    }
    return log;
  }

  function sanitizeActiveSession(raw) {
    if (!raw || !Array.isArray(raw.entries)) return null;
    var active = {
      dayId: typeof raw.dayId === 'string' ? raw.dayId : '',
      dayName: typeof raw.dayName === 'string' ? raw.dayName.slice(0, 60) : 'Session',
      startedAt: raw.startedAt || new Date().toISOString(),
      entries: []
    };
    raw.entries.forEach(function (rawEntry) {
      if (!rawEntry) return;
      var lib = D.exerciseById(rawEntry.exerciseId);
      var sets = [];
      (Array.isArray(rawEntry.sets) ? rawEntry.sets : []).forEach(function (s) {
        if (!s) return;
        sets.push({
          weightKg: Math.max(0, round(num(s.weightKg, 0), 2)),
          reps: clamp(Math.round(num(s.reps, 0)), 0, 100),
          rir: clamp(Math.round(num(s.rir, 0)), 0, 5),
          done: !!s.done,
          warmup: !!s.warmup,
          prefilled: !!s.prefilled
        });
      });
      var activeMuscle = lib ? lib.muscle : (D.MUSCLE_MAP[rawEntry.muscle] ? rawEntry.muscle : 'chest');
      var activeTargets = targetFields(rawEntry, lib, activeMuscle);
      active.entries.push({
        programExerciseId: rawEntry.programExerciseId || uid('ex'),
        exerciseId: lib ? lib.id : (rawEntry.exerciseId || 'custom'),
        name: lib ? lib.name : (rawEntry.name || 'Exercise'),
        muscle: activeMuscle,
        secondary: lib ? lib.secondary : [],
        primaryTarget: activeTargets.primaryTarget,
        secondaryMuscles: activeTargets.secondaryMuscles,
        targetSets: clamp(Math.round(num(rawEntry.targetSets, Array.isArray(rawEntry.sets) ? rawEntry.sets.length : 3)), 1, 12),
        baseTargetSets: clamp(Math.round(num(rawEntry.baseTargetSets, num(rawEntry.targetSets, Array.isArray(rawEntry.sets) ? rawEntry.sets.length : 3))), 1, 12),
        deload: !!rawEntry.deload,
        supersetNext: !!rawEntry.supersetNext,
        repMin: clamp(Math.round(num(rawEntry.repMin, 8)), 1, 100),
        repMax: clamp(Math.round(num(rawEntry.repMax, 12)), 1, 100),
        rir: clamp(Math.round(num(rawEntry.rir, 2)), 0, 5),
        rest: clamp(Math.round(num(rawEntry.rest, 90)), 0, 1200),
        sets: sets.length ? sets : [{ weightKg: 0, reps: 0, rir: 2, done: false, warmup: false, prefilled: false }]
      });
    });
    return active.entries.length ? active : null;
  }

  function sanitizeState(raw) {
    var base = defaultState();
    if (!raw || typeof raw !== 'object') {
      D.setCustomExercises([]);
      return base;
    }

    var profile = raw.profile || {};
    base.profile.name = typeof profile.name === 'string' ? profile.name.slice(0, 40) : '';
    base.profile.level = profile.level === 'experienced' ? 'experienced' : 'beginner';
    base.profile.days = clamp(Math.round(num(profile.days, 3)), 2, 6);
    base.profile.equipment = ['gym', 'dumbbell', 'bodyweight'].indexOf(profile.equipment) > -1 ? profile.equipment : 'gym';
    base.profile.goal = ['muscle', 'lose', 'gain', 'strength'].indexOf(profile.goal) > -1 ? profile.goal : 'muscle';
    base.profile.priority = D.MUSCLE_MAP[profile.priority] ? profile.priority : '';
    base.profile.bodyweightKg = clamp(num(profile.bodyweightKg, 75), 25, 350);
    base.profile.heightCm = clamp(num(profile.heightCm, 175), 120, 250);
    base.profile.age = clamp(Math.round(num(profile.age, 25)), 14, 90);
    base.profile.sex = profile.sex === 'female' ? 'female' : 'male';

    var settings = raw.settings || {};
    base.settings.theme = D.themeById(settings.theme).id;
    base.settings.units = settings.units === 'lb' ? 'lb' : 'kg';
    base.settings.chartExerciseId = typeof settings.chartExerciseId === 'string' ? settings.chartExerciseId.slice(0, 80) : '';
    base.settings.deload = !!settings.deload;

    var notes = raw.exerciseNotes && typeof raw.exerciseNotes === 'object' ? raw.exerciseNotes : {};
    Object.keys(notes).forEach(function (id) {
      if (typeof notes[id] !== 'string' || !notes[id].trim()) return;
      base.exerciseNotes[String(id).slice(0, 80)] = notes[id].trim().slice(0, 160);
    });

    var bwMap = {};
    var bodyweightLog = Array.isArray(raw.bodyweightLog) ? raw.bodyweightLog : [];
    bodyweightLog.forEach(function (entry) {
      if (!entry) return;
      var key = dateKey(entry.date);
      var rawKg = num(entry.kg, 0);
      if (!key || !(rawKg > 0)) return;
      bwMap[key] = { date: key, kg: round(clamp(rawKg, 25, 350), 2) };
    });
    base.bodyweightLog = Object.keys(bwMap).sort().map(function (key) { return bwMap[key]; });

    base.customExercises = sanitizeCustomExercises(raw.customExercises);
    D.setCustomExercises(base.customExercises);

    base.program = sanitizeProgram(raw.program);
    base.onboarded = !!(raw.onboarded && base.program);
    base.createdAt = raw.createdAt || base.createdAt;

    var history = Array.isArray(raw.workoutHistory) ? raw.workoutHistory : (Array.isArray(raw.logs) ? raw.logs : []);
    history.forEach(function (l) {
      var log = sanitizeLog(l);
      if (log) base.workoutHistory.push(log);
    });
    base.workoutHistory.sort(function (a, b) { return new Date(b.date) - new Date(a.date); });

    base.activeSession = sanitizeActiveSession(raw.activeSession);
    if (base.activeSession && !base.program) base.activeSession = null;
    return base;
  }

  var state = defaultState();

  function draftSnapshot(active) {
    var notes = {};
    (active.entries || []).forEach(function (entry) {
      if (!entry || !entry.exerciseId) return;
      var note = exerciseNote(entry.exerciseId);
      if (note) notes[entry.exerciseId] = note;
    });
    return {
      version: 1,
      dayId: active.dayId,
      dayName: active.dayName,
      startedAt: active.startedAt,
      updatedAt: new Date().toISOString(),
      entries: clone(active.entries || []),
      notes: notes
    };
  }

  function writeDraft(active) {
    if (!active || !Array.isArray(active.entries)) {
      removeDraft();
      return false;
    }
    try {
      if (!storageWrite(DRAFT_KEY, JSON.stringify(draftSnapshot(active)))) {
        console.warn('FitCheck: could not save the active workout draft.');
        return false;
      }
      return true;
    } catch (err) {
      console.warn('FitCheck: could not save the active workout draft.', err);
      return false;
    }
  }

  function removeDraft() {
    storageRemove(DRAFT_KEY);
  }

  function readDraft() {
    try {
      var raw = storageRead(DRAFT_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch (err) {
      return null;
    }
  }

  function restoreDraftOnLoad() {
    var draft = readDraft();
    var session = draft ? sanitizeActiveSession(draft) : null;
    var dayExists = !!(session && state.program && state.program.days.some(function (day) {
      return day.id === session.dayId;
    }));
    if (session && dayExists && (!state.activeSession || state.activeSession.dayId === session.dayId)) {
      state.activeSession = session;
      if (draft.notes && typeof draft.notes === 'object') {
        var notes = draft.notes;
        (session.entries || []).forEach(function (entry) {
          var note = typeof notes[entry.exerciseId] === 'string' ? notes[entry.exerciseId].trim().slice(0, 160) : '';
          if (note) state.exerciseNotes[entry.exerciseId] = note;
          else delete state.exerciseNotes[entry.exerciseId];
        });
      }
      if (state.activeSession) writeDraft(state.activeSession);
      return;
    }
    if (state.activeSession) {
      writeDraft(state.activeSession);
    } else if (draft && !dayExists) {
      removeDraft();
    }
  }

  function load() {
    try {
      var raw = storageRead(KEY);
      state = raw ? sanitizeState(JSON.parse(raw)) : defaultState();
    } catch (err) {
      console.warn('FitCheck: could not read saved state.', err);
      state = defaultState();
    }
    D.setCustomExercises(state.customExercises || []);
    restoreDraftOnLoad();
    return state;
  }

  function save() {
    try {
      if (!storageWrite(KEY, JSON.stringify(state))) {
        console.warn('FitCheck: could not save state.');
        return false;
      }
      if (state.activeSession) writeDraft(state.activeSession);
      else removeDraft();
      return true;
    } catch (err) {
      console.warn('FitCheck: could not save state.', err);
      return false;
    }
  }

  function get() { return state; }

  function replace(raw) {
    state = sanitizeState(raw);
    save();
    return state;
  }

  function reset() {
    storageRemove(KEY);
    removeDraft();
    state = defaultState();
    D.setCustomExercises([]);
    return state;
  }

  function applyTheme(themeId) {
    var theme = D.themeById(themeId);
    document.documentElement.setAttribute('data-theme', theme.id);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme.id === 'chalk' ? '#f2f2ed' : theme.id === 'sand' ? '#f1ebe0' : theme.id === 'cobalt' ? '#061120' : '#0c0e12');
    state.settings.theme = theme.id;
  }

  function setTheme(themeId) {
    applyTheme(themeId);
    save();
  }

  function setUnits(units) {
    state.settings.units = units === 'lb' ? 'lb' : 'kg';
    save();
  }

  /* ------------------------------------------------------------------------
     Deload mode
     ------------------------------------------------------------------------ */
  function isDeload() {
    return !!state.settings.deload;
  }

  function setDeload(enabled) {
    state.settings.deload = !!enabled;
    save();
    return state.settings.deload;
  }

  function deloadSets(sets) {
    var baseline = Math.max(1, Math.round(num(sets, 1)));
    return Math.min(baseline, Math.max(2, Math.round(baseline * DELOAD_SET_FACTOR)));
  }

  function deloadWeightKg(kg) {
    var value = num(kg, 0);
    return value > 0 ? round(value * DELOAD_LOAD_FACTOR, 2) : 0;
  }

  function weekKey(value) {
    var d = startOfWeek(value);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function consecutiveTrainingWeeks() {
    if (!state.workoutHistory.length) return 0;
    var weeks = {};
    var latest = 0;
    state.workoutHistory.forEach(function (log) {
      var time = new Date(log.date).getTime();
      if (!isFinite(time)) return;
      weeks[weekKey(log.date)] = true;
      if (time > latest) latest = time;
    });
    if (!latest) return 0;
    var currentWeek = startOfWeek(new Date());
    var latestWeek = startOfWeek(new Date(latest));
    var gap = Math.round((currentWeek.getTime() - latestWeek.getTime()) / 604800000);
    if (gap > 1) return 0;
    var cursor = startOfWeek(new Date(latest));
    var count = 0;
    while (weeks[weekKey(cursor)]) {
      count += 1;
      cursor.setDate(cursor.getDate() - 7);
    }
    return count;
  }

  function supersetRanges(items) {
    var list = Array.isArray(items) ? items : [];
    var groups = [];
    var start = 0;
    for (var i = 0; i < list.length; i += 1) {
      var linked = !!list[i].supersetNext && i < list.length - 1;
      if (!linked) {
        groups.push({ start: start, end: i });
        start = i + 1;
      }
    }
    if (start < list.length) groups.push({ start: start, end: list.length - 1 });
    return groups;
  }

  /* ------------------------------------------------------------------------
     Custom exercises
     ------------------------------------------------------------------------ */
  function getCustomExercises() {
    return Array.isArray(state.customExercises) ? state.customExercises.slice() : [];
  }

  function customExerciseById(id) {
    return getCustomExercises().filter(function (ex) { return ex.id === id; })[0] || null;
  }

  function addCustomExercise(input) {
    var ex = sanitizeCustomExercises([input])[0];
    if (!ex) return null;
    if (!Array.isArray(state.customExercises)) state.customExercises = [];
    state.customExercises.push(ex);
    D.setCustomExercises(state.customExercises);
    save();
    return ex;
  }

  function propagateCustomExercise(ex) {
    if (!state.program) return;
    state.program.days.forEach(function (day) {
      (day.exercises || []).forEach(function (entry) {
        if (entry.exerciseId === ex.id) applyExerciseSnapshot(entry, ex);
      });
    });
    if (state.activeSession) {
      (state.activeSession.entries || []).forEach(function (entry) {
        if (entry.exerciseId === ex.id) applyExerciseSnapshot(entry, ex);
      });
    }
  }

  function updateCustomExercise(id, input) {
    var list = getCustomExercises();
    var index = -1;
    list.forEach(function (ex, i) { if (ex.id === id) index = i; });
    if (index === -1) return null;
    var payload = {};
    Object.keys(input || {}).forEach(function (key) { payload[key] = input[key]; });
    payload.id = id;
    var ex = sanitizeCustomExercises([payload])[0];
    if (!ex) return null;
    list[index] = ex;
    state.customExercises = list;
    D.setCustomExercises(list);
    propagateCustomExercise(ex);
    save();
    return ex;
  }

  function deleteCustomExercise(id) {
    var list = getCustomExercises();
    var exists = list.some(function (ex) { return ex.id === id; });
    if (!exists) return false;
    state.customExercises = list.filter(function (ex) { return ex.id !== id; });
    D.setCustomExercises(state.customExercises);
    if (state.program) {
      state.program.days.forEach(function (day) {
        var exercises = day.exercises || [];
        var index = exercises.findIndex(function (ex) { return ex.exerciseId === id; });
        if (index > 0 && exercises[index - 1].supersetNext) exercises[index - 1].supersetNext = false;
        day.exercises = exercises.filter(function (ex) { return ex.exerciseId !== id; });
      });
    }
    if (state.activeSession) {
      state.activeSession.entries = (state.activeSession.entries || []).filter(function (entry) { return entry.exerciseId !== id; });
      if (!state.activeSession.entries.length) state.activeSession = null;
    }
    if (state.settings.chartExerciseId === id) state.settings.chartExerciseId = '';
    delete state.exerciseNotes[id];
    save();
    return true;
  }

  /* ------------------------------------------------------------------------
     Units
     ------------------------------------------------------------------------ */
  function kgToLb(kg) {
    return num(kg, 0) * LB;
  }

  function lbToKg(lb) {
    return num(lb, 0) / LB;
  }

  function toDisplayWeight(kg, units) {
    var n = num(kg, 0);
    var value = (units || state.settings.units) === 'lb' ? kgToLb(n) : n;
    return round(value, 1);
  }

  function toKg(value, units) {
    var n = num(value, 0);
    return round((units || state.settings.units) === 'lb' ? lbToKg(n) : n, 2);
  }

  function formatWeight(kg, units, withUnit) {
    var u = units || state.settings.units;
    if (kg == null || !isFinite(kg)) return '—';
    var value = toDisplayWeight(kg, u);
    var text = Math.abs(value - Math.round(value)) < 0.001 ? String(Math.round(value)) : value.toFixed(1);
    if (withUnit === false) return text;
    return text + ' ' + (u === 'lb' ? 'lb' : 'kg');
  }

  function formatVolume(kg, units) {
    var u = units || state.settings.units;
    var n = Math.max(0, num(kg, 0));
    var value = u === 'lb' ? kgToLb(n) : n;
    var rounded = Math.round(value);
    return rounded.toLocaleString('en-US') + ' ' + (u === 'lb' ? 'lb' : 'kg');
  }

  function incrementKg(exerciseId, units) {
    var lib = D.exerciseById(exerciseId);
    var isolation = lib && lib.type === 'isolation';
    var u = units || state.settings.units;
    return u === 'lb' ? (isolation ? 1.134 : 2.268) : (isolation ? 1.25 : 2.5);
  }

  /* ------------------------------------------------------------------------
     Program volume
     ------------------------------------------------------------------------ */
  function emptyVolume() {
    var map = {};
    D.MUSCLES.forEach(function (m) { map[m.id] = { id: m.id, name: m.name, primary: 0, secondary: 0, total: 0 }; });
    return map;
  }

  function emptySubVolume() {
    var map = {};
    D.MUSCLES.forEach(function (m) {
      D.subMusclesFor(m.id).forEach(function (sub) {
        map[sub.id] = { id: sub.id, name: sub.name, parent: m.id, primary: 0, secondary: 0, total: 0 };
      });
    });
    return map;
  }

  function addSubStimulus(map, primaryTarget, secondaryMuscles, count) {
    if (map[primaryTarget]) map[primaryTarget].primary += count;
    (secondaryMuscles || []).forEach(function (id) {
      if (map[id] && id !== primaryTarget) map[id].secondary += count * 0.5;
    });
  }

  function attachSubVolume(rows, subMap) {
    rows.forEach(function (row) {
      row.subMuscles = D.subMusclesFor(row.id).map(function (sub) {
        var data = subMap[sub.id];
        var total = round(data.primary + data.secondary, 1);
        return {
          id: sub.id,
          name: sub.name,
          primary: round(data.primary, 1),
          secondary: round(data.secondary, 1),
          total: total,
          zero: total <= 0
        };
      });
    });
    return rows;
  }

  function programVolume(program) {
    var map = emptyVolume();
    var subMap = emptySubVolume();
    if (!program || !Array.isArray(program.days)) return [];
    program.days.forEach(function (day) {
      (day.exercises || []).forEach(function (ex) {
        var sets = num(ex.sets, 0);
        if (map[ex.muscle]) map[ex.muscle].primary += sets;
        (ex.secondary || []).forEach(function (m) {
          if (map[m] && m !== ex.muscle) map[m].secondary += sets * 0.5;
        });
        addSubStimulus(subMap, ex.primaryTarget, ex.secondaryMuscles, sets);
      });
    });
    var rows = D.MUSCLES.map(function (m) {
      var row = map[m.id];
      row.primary = round(row.primary, 1);
      row.secondary = round(row.secondary, 1);
      row.total = round(row.primary + row.secondary, 1);
      row.zone = volumeZone(row.total, m);
      return row;
    });
    return attachSubVolume(rows, subMap);
  }

  function volumeZone(total, muscle) {
    var min = muscle.min || 8;
    var max = muscle.max || 20;
    if (total < min) return { id: 'low', label: 'Low' };
    if (total > max) return { id: 'high', label: 'High' };
    return { id: 'target', label: 'Target' };
  }

  function plannedSets(program, deload) {
    var total = 0;
    if (!program) return 0;
    program.days.forEach(function (day) {
      (day.exercises || []).forEach(function (ex) { total += deload ? deloadSets(ex.sets) : num(ex.sets, 0); });
    });
    return total;
  }

  /* ------------------------------------------------------------------------
     Logs, last performance, progression, PRs
     ------------------------------------------------------------------------ */
  function sortedLogsDesc() {
    return state.workoutHistory.slice().sort(function (a, b) { return new Date(b.date) - new Date(a.date); });
  }

  function isWorkingSet(set) {
    return !!set && !set.warmup;
  }

  function workingSets(sets) {
    return (sets || []).filter(isWorkingSet);
  }

  function setVolume(weightKg, reps) {
    return Math.max(0, num(weightKg, 0)) * Math.max(0, num(reps, 0));
  }

  function lastEntryForExercise(exerciseId) {
    var logs = sortedLogsDesc();
    for (var i = 0; i < logs.length; i += 1) {
      var entries = logs[i].entries || [];
      for (var j = 0; j < entries.length; j += 1) {
        if (entries[j].exerciseId === exerciseId && entries[j].sets.length) {
          return {
            date: logs[i].date,
            dayName: logs[i].dayName,
            sets: entries[j].sets,
            logId: logs[i].id
          };
        }
      }
    }
    return null;
  }

  function estimated1RM(weightKg, reps) {
    var weight = Math.max(0, num(weightKg, 0));
    var count = Math.max(0, num(reps, 0));
    if (!weight || !count) return 0;
    if (count === 1) return weight;
    return weight * (1 + count / 30);
  }

  function bestE1rm(sets) {
    var best = 0;
    (sets || []).forEach(function (s) {
      if (!isWorkingSet(s)) return;
      var e = estimated1RM(s.weightKg, s.reps);
      if (e > best) best = e;
    });
    return best;
  }

  function topSet(sets) {
    var best = null;
    var bestScore = -1;
    (sets || []).forEach(function (s) {
      if (!isWorkingSet(s)) return;
      var score = estimated1RM(s.weightKg, s.reps);
      if (score > bestScore) { bestScore = score; best = s; }
    });
    return best;
  }

  function heaviestSet(sets) {
    var best = null;
    (sets || []).forEach(function (s) {
      if (!isWorkingSet(s)) return;
      if (!best || num(s.weightKg, 0) > num(best.weightKg, 0) ||
        (num(s.weightKg, 0) === num(best.weightKg, 0) && num(s.reps, 0) > num(best.reps, 0))) {
        best = s;
      }
    });
    return best;
  }

  function allSetsDone(sets) {
    return sets && sets.length && sets.every(function (s) { return s.done; });
  }

  function hitTopRange(sets, repMax, targetRir) {
    var working = workingSets(sets).filter(function (s) { return s.done !== false && num(s.reps, 0) > 0; });
    return !!working.length && working.every(function (s) {
      return num(s.reps, 0) >= repMax && (targetRir == null || num(s.rir, 0) >= targetRir);
    });
  }

  function maxWeight(sets) {
    var best = 0;
    (sets || []).forEach(function (s) {
      if (!isWorkingSet(s)) return;
      if (num(s.weightKg, 0) > best) best = num(s.weightKg, 0);
    });
    return best;
  }

  function progressionFor(exercise) {
    var last = lastEntryForExercise(exercise.exerciseId);
    if (!last) {
      return {
        last: null,
        topRange: false,
        suggestedKg: null,
        message: 'No history yet — pick a load that leaves 2 reps in reserve.'
      };
    }
    var top = hitTopRange(last.sets, exercise.repMax, exercise.rir);
    var bestWeight = maxWeight(last.sets);
    var inc = incrementKg(exercise.exerciseId);
    var suggested = top ? round(bestWeight + inc, 2) : null;
    return {
      last: last,
      topRange: top,
      suggestedKg: suggested,
      incrementKg: inc,
      message: top
        ? 'Top of range hit last session. Add load on the first working set and build back up.'
        : 'Stay with the same load and add reps across sets before adding weight.'
    };
  }

  function computePRs() {
    var map = {};
    var logs = sortedLogsDesc();
    logs.forEach(function (log) {
      (log.entries || []).forEach(function (entry) {
        var working = workingSets(entry.sets);
        if (!working.length) return;
        if (!map[entry.exerciseId]) {
          map[entry.exerciseId] = {
            exerciseId: entry.exerciseId,
            name: entry.name,
            muscle: entry.muscle,
            bestE1rm: 0,
            bestSet: null,
            heaviestSet: null,
            date: null,
            sessions: [],
            latestE1rm: 0,
            previousE1rm: 0
          };
        }
        var pr = map[entry.exerciseId];
        var sessionBest = bestE1rm(working);
        var sessionHeaviest = heaviestSet(working);
        pr.sessions.push({ date: log.date, best: sessionBest });
        if (!pr.date) pr.date = log.date;
        if (!pr.bestSet) pr.bestSet = topSet(working);
        if (!pr.heaviestSet) pr.heaviestSet = sessionHeaviest;
        else if (sessionHeaviest && (num(sessionHeaviest.weightKg, 0) > num(pr.heaviestSet.weightKg, 0) ||
          (num(sessionHeaviest.weightKg, 0) === num(pr.heaviestSet.weightKg, 0) && num(sessionHeaviest.reps, 0) > num(pr.heaviestSet.reps, 0)))) {
          pr.heaviestSet = sessionHeaviest;
        }
        if (sessionBest > pr.bestE1rm) {
          pr.bestE1rm = sessionBest;
          pr.bestSet = topSet(working);
          pr.date = log.date;
        }
      });
    });
    return Object.keys(map).map(function (k) {
      var pr = map[k];
      var latest = pr.sessions[0] || { best: 0 };
      var previous = pr.sessions[1] || { best: 0 };
      pr.latestE1rm = round(latest.best, 1);
      pr.previousE1rm = round(previous.best, 1);
      pr.bestE1rm = round(pr.bestE1rm, 1);
      pr.trend = latest.best > 0 && previous.best > 0 && latest.best !== previous.best
        ? round((latest.best - previous.best) / previous.best * 100, 1)
        : null;
      delete pr.sessions;
      return pr;
    }).sort(function (a, b) {
      if (b.bestE1rm !== a.bestE1rm) return b.bestE1rm - a.bestE1rm;
      return a.name.localeCompare(b.name);
    });
  }

  /* ------------------------------------------------------------------------
     Calendar / aggregate stats
     ------------------------------------------------------------------------ */
  function startOfWeek(date) {
    var d = new Date(date);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return d;
  }

  function thisWeekLogs() {
    var start = startOfWeek(new Date());
    return state.workoutHistory.filter(function (log) { return new Date(log.date) >= start; });
  }

  function logVolume(log) {
    var vol = 0;
    (log.entries || []).forEach(function (entry) {
      (entry.sets || []).forEach(function (s) {
        if (s.warmup) return;
        vol += setVolume(s.weightKg, s.reps);
      });
    });
    return vol;
  }

  function logSets(log) {
    var count = 0;
    (log.entries || []).forEach(function (entry) {
      (entry.sets || []).forEach(function (s) { if (!s.warmup) count += 1; });
    });
    return count;
  }

  function totalVolume() {
    return state.workoutHistory.reduce(function (sum, log) { return sum + logVolume(log); }, 0);
  }

  function totalSets() {
    return state.workoutHistory.reduce(function (sum, log) { return sum + logSets(log); }, 0);
  }

  function prSummary() {
    return computePRs().filter(function (p) { return p.bestE1rm > 0; });
  }

  function weeklySeries(weeks) {
    var count = weeks || 8;
    var series = [];
    var currentStart = startOfWeek(new Date());
    for (var i = count - 1; i >= 0; i -= 1) {
      var start = new Date(currentStart);
      start.setDate(start.getDate() - i * 7);
      var end = new Date(start);
      end.setDate(end.getDate() + 7);
      var logs = state.workoutHistory.filter(function (log) {
        var d = new Date(log.date);
        return d >= start && d < end;
      });
      var volume = logs.reduce(function (sum, l) { return sum + logVolume(l); }, 0);
      var sets = logs.reduce(function (sum, l) { return sum + logSets(l); }, 0);
      series.push({
        start: start,
        end: end,
        volume: round(volume, 0),
        sets: sets,
        sessions: logs.length,
        label: start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        isCurrent: i === 0
      });
    }
    return series;
  }

  function sessionStreak() {
    if (!state.workoutHistory.length) return 0;
    var weeks = {};
    state.workoutHistory.forEach(function (log) {
      var d = startOfWeek(log.date);
      weeks[d.toISOString().slice(0, 10)] = true;
    });
    var cursor = startOfWeek(new Date());
    var streak = 0;
    while (weeks[cursor.toISOString().slice(0, 10)]) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 7);
    }
    return streak;
  }

  function activityFactor(days) {
    var d = clamp(Math.round(num(days, 3)), 2, 6);
    if (d >= 6) return 1.65;
    if (d >= 4) return 1.55;
    return 1.375;
  }

  function nutrition(profile) {
    var p = profile || state.profile;
    var goal = D.goalById(p.goal);
    var bw = clamp(num(p.bodyweightKg, 75), 25, 350);
    var height = clamp(num(p.heightCm, 175), 120, 250);
    var age = clamp(Math.round(num(p.age, 25)), 14, 90);
    var sex = p.sex === 'female' ? 'female' : 'male';
    var days = clamp(Math.round(num(p.days, 3)), 2, 6);
    var bmr = 10 * bw + 6.25 * height - 5 * age + (sex === 'female' ? -161 : 5);
    var factor = activityFactor(days);
    var tdee = bmr * factor;
    var calories = Math.round((tdee + num(goal.surplus, 0)) / 10) * 10;
    var proteinFactor = num(goal.proteinLb, 0.9);
    var protein = Math.round(kgToLb(bw) * proteinFactor);
    var fat = Math.round(bw * 0.8);
    var carbs = Math.max(0, Math.round((calories - protein * 4 - fat * 9) / 4));
    return {
      calories: calories,
      protein: protein,
      fat: fat,
      carbs: carbs,
      bodyweightKg: bw,
      heightCm: height,
      age: age,
      sex: sex,
      days: days,
      bmr: Math.round(bmr),
      tdee: Math.round(tdee),
      activity: factor,
      proteinLb: proteinFactor,
      goal: goal.id
    };
  }

  function programWeek(program) {
    if (!program || !program.createdAt) return 1;
    var days = Math.max(1, Math.floor((Date.now() - new Date(program.createdAt).getTime()) / 604800000) + 1);
    return days;
  }

  function nextDay(program) {
    if (!program || !program.days.length) return null;
    if (state.activeSession) {
      var activeDay = program.days.filter(function (d) { return d.id === state.activeSession.dayId; })[0];
      if (activeDay) return activeDay;
    }
    if (!state.workoutHistory.length) return program.days[0];
    var last = sortedLogsDesc()[0];
    var index = program.days.findIndex(function (d) { return d.id === last.dayId; });
    if (index === -1) return program.days[0];
    return program.days[(index + 1) % program.days.length];
  }

  function weekDayCompletion(program) {
    if (!program) return [];
    var start = startOfWeek(new Date());
    return program.days.map(function (day) {
      var done = state.workoutHistory.some(function (log) {
        return log.dayId === day.id && new Date(log.date) >= start;
      });
      return { day: day, done: done };
    });
  }

  function findSessionEntry(log, exerciseId) {
    return (log.entries || []).find(function (e) { return e.exerciseId === exerciseId; }) || null;
  }

  function weeklyMuscleVolume() {
    var map = emptyVolume();
    var subMap = emptySubVolume();
    var start = startOfWeek(new Date());
    state.workoutHistory.forEach(function (log) {
      if (new Date(log.date) < start) return;
      (log.entries || []).forEach(function (entry) {
        var lib = D.exerciseById(entry.exerciseId);
        var primary = lib ? lib.muscle : entry.muscle;
        var secondary = lib ? lib.secondary : (entry.secondary || []);
        var primaryTarget = entry.primaryTarget || (lib && lib.primaryTarget);
        var secondaryMuscles = entry.secondaryMuscles || (lib && lib.secondaryMuscles) || [];
        var count = workingSets(entry.sets).length;
        if (!count) return;
        if (map[primary]) map[primary].primary += count;
        secondary.forEach(function (m) {
          if (map[m] && m !== primary) map[m].secondary += count * 0.5;
        });
        addSubStimulus(subMap, primaryTarget, secondaryMuscles, count);
      });
    });
    var rows = D.MUSCLES.map(function (m) {
      var row = map[m.id];
      row.primary = round(row.primary, 1);
      row.secondary = round(row.secondary, 1);
      row.total = round(row.primary + row.secondary, 1);
      row.zone = volumeZone(row.total, m);
      return row;
    });
    return attachSubVolume(rows, subMap);
  }

  function trackedExercises() {
    var map = {};
    sortedLogsDesc().forEach(function (log) {
      (log.entries || []).forEach(function (entry) {
        if (!workingSets(entry.sets).length) return;
        if (!map[entry.exerciseId]) {
          map[entry.exerciseId] = {
            id: entry.exerciseId,
            name: entry.name,
            muscle: entry.muscle,
            sessions: 0,
            lastDate: log.date
          };
        }
        map[entry.exerciseId].sessions += 1;
        if (new Date(log.date) > new Date(map[entry.exerciseId].lastDate)) {
          map[entry.exerciseId].lastDate = log.date;
        }
      });
    });
    return Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) {
      if (b.sessions !== a.sessions) return b.sessions - a.sessions;
      return new Date(b.lastDate) - new Date(a.lastDate);
    });
  }

  function exerciseStrengthSeries(exerciseId) {
    var points = [];
    sortedLogsDesc().forEach(function (log) {
      (log.entries || []).forEach(function (entry) {
        if (entry.exerciseId !== exerciseId) return;
        var working = workingSets(entry.sets);
        if (!working.length) return;
        points.push({
          date: log.date,
          dayName: log.dayName,
          e1rm: round(bestE1rm(working), 1),
          topWeight: round(maxWeight(working), 2)
        });
      });
    });
    points.sort(function (a, b) { return new Date(a.date) - new Date(b.date); });
    return points;
  }

  function exerciseNote(exerciseId) {
    return (exerciseId && state.exerciseNotes[exerciseId]) || '';
  }

  function setExerciseNote(exerciseId, text) {
    if (typeof exerciseId !== 'string' || !exerciseId) return;
    var value = typeof text === 'string' ? text.slice(0, 160) : '';
    if (value.trim()) state.exerciseNotes[exerciseId] = value.trim();
    else delete state.exerciseNotes[exerciseId];
    save();
  }

  function bodyweightSeries() {
    return state.bodyweightLog.map(function (entry) {
      return { date: entry.date, kg: entry.kg };
    });
  }

  function latestBodyweight() {
    return state.bodyweightLog.length ? state.bodyweightLog[state.bodyweightLog.length - 1] : null;
  }

  function logBodyweight(date, kg) {
    var key = dateKey(date) || dateKey(new Date());
    var raw = num(kg, 0);
    if (!key || !(raw > 0)) return null;
    var entry = { date: key, kg: round(clamp(raw, 25, 350), 2) };
    state.bodyweightLog = state.bodyweightLog.filter(function (e) { return e.date !== key; });
    state.bodyweightLog.push(entry);
    state.bodyweightLog.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    save();
    return entry;
  }

  function deleteBodyweight(date) {
    var key = dateKey(date);
    if (!key) return;
    state.bodyweightLog = state.bodyweightLog.filter(function (e) { return e.date !== key; });
    save();
  }

  function setChartExercise(exerciseId) {
    state.settings.chartExerciseId = typeof exerciseId === 'string' ? exerciseId.slice(0, 80) : '';
    save();
  }

  function isBarbellExercise(exerciseId) {
    var lib = D.exerciseById(exerciseId);
    if (!lib) return false;
    if (lib.equip === 'barbell') return true;
    if (/barbell/i.test(lib.name)) return true;
    return !!BARBELL_IDS[lib.id];
  }

  function plateMath(totalDisplay, units) {
    var u = units === 'lb' ? 'lb' : 'kg';
    var set = PLATES[u];
    var target = Math.max(0, round(num(totalDisplay, 0), 2));
    var perSideRaw = Math.max(0, (target - set.bar) / 2);
    var remaining = round(perSideRaw, 2);
    var used = [];
    set.sizes.forEach(function (size) {
      var count = Math.floor((remaining + 1e-9) / size);
      if (count > 0) {
        used.push({ weight: size, count: count });
        remaining = round(remaining - size * count, 3);
      }
    });
    return {
      units: u,
      bar: set.bar,
      total: target,
      perSide: round(perSideRaw, 2),
      plates: used,
      remainder: Math.max(0, remaining),
      exact: remaining < 0.01,
      underBar: target < set.bar
    };
  }

  /* ------------------------------------------------------------------------
     Sample history
     ------------------------------------------------------------------------ */
  var SAMPLE_BASE_WEIGHT = {
    'bb-bench': 60, 'incline-bb': 50, 'db-bench': 24, 'machine-press': 45, 'cable-fly': 15,
    'back-squat': 80, 'front-squat': 60, 'leg-press': 110, 'hack-squat': 70, 'goblet-squat': 24,
    'db-lunge': 14, 'leg-extension': 40, 'leg-curl': 30, 'seated-leg-curl': 30,
    'bb-rdl': 70, 'db-rdl': 20, 'hip-thrust': 80, 'standing-calf': 40, 'seated-calf': 30,
    'ohp-bb': 35, 'db-shoulder-press': 16, 'lateral-raise-db': 8, 'cable-lateral': 7.5,
    'face-pull': 20, 'rear-delt-fly-db': 8, 'lat-pulldown': 45, 'bb-row': 50, 'db-row': 20,
    'seated-cable-row': 45, 'chest-supported-row': 20, 'tbar-row': 45, 'machine-row': 45,
    'straight-arm-pulldown': 20, 'db-pullover': 16, 'bb-curl': 25, 'db-curl': 10,
    'hammer-curl': 10, 'cable-curl': 15, 'preacher-curl': 20, 'triceps-pushdown': 25,
    'overhead-cable-ext': 20, 'close-grip-bench': 45, 'skullcrusher': 20, 'db-overhead-ext': 12,
    'cable-crunch': 20
  };

  function sampleBaseWeight(ex) {
    if (SAMPLE_BASE_WEIGHT[ex.exerciseId]) return SAMPLE_BASE_WEIGHT[ex.exerciseId];
    var lib = D.exerciseById(ex.exerciseId);
    var equip = lib ? lib.equip : (ex.equip || 'gym');
    var type = lib ? lib.type : (ex.type || 'compound');
    var compound = type !== 'isolation';
    var byMuscle = {
      quads: compound ? 70 : 35,
      hamstrings: compound ? 65 : 30,
      glutes: compound ? 70 : 35,
      back: compound ? 50 : 22,
      chest: compound ? 50 : 18,
      shoulders: compound ? 35 : 10,
      biceps: 12,
      triceps: 18,
      calves: 20,
      abs: compound ? 10 : 8
    };
    if (equip === 'dumbbell') return compound ? 18 : 10;
    if (equip === 'bodyweight') return compound ? 10 : 5;
    return byMuscle[ex.muscle] || (compound ? 40 : 12);
  }

  function sampleDays() {
    var program = state.program;
    if (program && Array.isArray(program.days)) {
      var days = program.days.filter(function (day) {
        return day && Array.isArray(day.exercises) && day.exercises.length;
      });
      if (days.length) return days;
    }
    var defs = [
      { name: 'Sample Full Body A', ids: ['bb-bench', 'bb-row', 'back-squat'] },
      { name: 'Sample Full Body B', ids: ['ohp-bb', 'lat-pulldown', 'bb-rdl'] },
      { name: 'Sample Full Body C', ids: ['incline-bb', 'seated-cable-row', 'leg-press'] }
    ];
    return defs.map(function (def, dayIndex) {
      var exercises = def.ids.map(function (id, exIndex) {
        var lib = D.exerciseById(id);
        if (!lib) return null;
        var targets = targetFields({}, lib, lib.muscle);
        return {
          id: 'sample-ex-' + dayIndex + '-' + exIndex,
          exerciseId: lib.id,
          name: lib.name,
          muscle: lib.muscle,
          secondary: (lib.secondary || []).slice(),
          primaryTarget: targets.primaryTarget,
          secondaryMuscles: targets.secondaryMuscles,
          sets: 3,
          repMin: lib.type === 'isolation' ? 10 : 6,
          repMax: lib.type === 'isolation' ? 15 : 10,
          rir: 2,
          rest: 90,
          supersetNext: false
        };
      }).filter(Boolean);
      return { id: 'sample-day-' + dayIndex, name: def.name, exercises: exercises };
    }).filter(function (day) { return day.exercises.length; });
  }

  function loadSampleHistory() {
    var days = sampleDays();
    if (!days.length) return null;
    var now = new Date();
    var totalSessions = days.length * 4;
    var firstWeekStart = startOfWeek(now);
    firstWeekStart.setDate(firstWeekStart.getDate() - 21);
    firstWeekStart.setHours(8, 0, 0, 0);
    var spanMs = Math.max(1, now.getTime() - firstWeekStart.getTime());
    var priorBest = {};
    var rawLogs = [];

    for (var k = 0; k < totalSessions; k += 1) {
      var ageRatio = days.length === 1
        ? (totalSessions - 1 - k) / 3
        : 1 - (k / (totalSessions - 1));
      var finished;
      if (days.length === 1) {
        finished = new Date(now.getTime() - (totalSessions - 1 - k) * 7 * 86400000);
      } else {
        finished = new Date(now.getTime() - ageRatio * spanMs);
      }
      var week = Math.floor(k / days.length);
      var day = days[k % days.length];
      var durationMin = 47 + ((k * 7 + 5) % 19);
      var started = new Date(finished.getTime() - durationMin * 60000);
      var entries = [];
      var logPrs = [];

      day.exercises.forEach(function (ex) {
        var lib = D.exerciseById(ex.exerciseId);
        var exerciseId = lib ? lib.id : ex.exerciseId;
        var muscle = lib ? lib.muscle : (D.MUSCLE_MAP[ex.muscle] ? ex.muscle : 'chest');
        var targets = targetFields(ex, lib, muscle, true);
        var repMin = clamp(Math.round(num(ex.repMin, lib && lib.type === 'isolation' ? 10 : 6)), 1, 100);
        var repMax = clamp(Math.round(num(ex.repMax, repMin + 4)), repMin, 100);
        var targetRir = clamp(Math.round(num(ex.rir, 2)), 0, 5);
        var setCount = clamp(Math.round(num(ex.sets, 3)), 1, 6);
        var inc = incrementKg(exerciseId, 'kg');
        var base = sampleBaseWeight({ exerciseId: exerciseId, muscle: muscle, equip: lib ? lib.equip : ex.equip, type: lib ? lib.type : ex.type });
        var weightKg = round(base + week * inc, 2);
        var reps = clamp(repMax - (3 - week), repMin, repMax);
        var rir = week >= 2 ? targetRir : Math.min(5, targetRir + 1);
        var sets = [];
        for (var s = 0; s < setCount; s += 1) {
          var setReps = week === 3 ? repMax : Math.max(repMin, reps - (s > 0 ? 1 : 0));
          sets.push({
            weightKg: weightKg,
            reps: setReps,
            rir: week === 3 ? targetRir : rir,
            warmup: false
          });
        }
        var working = sets.filter(function (set) { return !set.warmup; });
        var e1rm = bestE1rm(working);
        var topWeight = maxWeight(working);
        var topReps = working.reduce(function (max, set) { return Math.max(max, set.reps); }, 0);
        var prior = priorBest[exerciseId];
        var entryPrs = [];
        if (prior && working.length) {
          if (e1rm > prior.e1rm + 0.05) {
            entryPrs.push({ label: 'e1RM ' + formatWeight(e1rm), kind: 'e1rm' });
          }
          if (topWeight > prior.weight + 0.05 && topWeight > 0) {
            entryPrs.push({ label: 'Top set ' + formatWeight(topWeight), kind: 'weight' });
          } else if (!entryPrs.length && topReps > prior.reps && prior.reps > 0) {
            entryPrs.push({ label: topReps + ' rep set', kind: 'reps' });
          }
        }
        entryPrs.forEach(function (pr) {
          logPrs.push({ exerciseId: exerciseId, name: lib ? lib.name : ex.name, label: pr.label, kind: pr.kind });
        });
        priorBest[exerciseId] = {
          e1rm: Math.max(prior ? prior.e1rm : 0, e1rm),
          weight: Math.max(prior ? prior.weight : 0, topWeight),
          reps: Math.max(prior ? prior.reps : 0, topReps)
        };
        entries.push({
          exerciseId: exerciseId,
          name: lib ? lib.name : ex.name,
          muscle: muscle,
          secondary: lib ? lib.secondary.slice() : (ex.secondary || []).slice(),
          primaryTarget: targets.primaryTarget,
          secondaryMuscles: targets.secondaryMuscles,
          note: exerciseNote(exerciseId),
          sets: sets,
          prs: entryPrs
        });
      });

      if (!entries.length) continue;
      rawLogs.push({
        id: uid('sample-log'),
        date: finished.toISOString(),
        dayId: day.id,
        dayName: day.name,
        startedAt: started.toISOString(),
        finishedAt: finished.toISOString(),
        durationSec: durationMin * 60,
        prs: logPrs,
        entries: entries
      });
    }

    var logs = [];
    rawLogs.forEach(function (rawLog) {
      var clean = sanitizeLog(rawLog);
      if (clean) logs.push(clean);
    });
    if (!logs.length) return null;
    logs.sort(function (a, b) { return new Date(b.date) - new Date(a.date); });
    state.workoutHistory = logs;

    var baseBw = clamp(num(state.profile.bodyweightKg, 75), 25, 350);
    var goal = state.profile.goal;
    var weeklyChange = goal === 'lose' ? -0.35 : goal === 'gain' ? 0.25 : goal === 'muscle' ? 0.15 : 0.05;
    var bwMap = {};
    (state.bodyweightLog || []).forEach(function (entry) {
      if (entry && entry.date) bwMap[entry.date] = entry;
    });
    var checkinCount = 0;
    for (var w = 0; w < 4; w += 1) {
      var when = new Date(now.getTime() - (3 - w) * 7 * 86400000);
      var key = dateKey(when);
      var jitter = w === 2 ? 0.15 : w === 0 ? -0.1 : 0;
      var kg = round(clamp(baseBw + weeklyChange * (w - 3) + jitter, 25, 350), 1);
      if (!key) continue;
      bwMap[key] = { date: key, kg: kg };
      checkinCount += 1;
    }
    state.bodyweightLog = Object.keys(bwMap).sort().map(function (key) { return bwMap[key]; });

    var tracked = trackedExercises();
    var chartValid = tracked.some(function (item) { return item.id === state.settings.chartExerciseId; });
    if (!chartValid) state.settings.chartExerciseId = tracked.length ? tracked[0].id : '';

    save();
    return { sessions: logs.length, checkins: checkinCount };
  }

  function exportPayload() {
    return {
      app: 'FitCheck',
      schema: 1,
      exportedAt: new Date().toISOString(),
      state: clone(state)
    };
  }

  function importPayload(raw) {
    if (!raw || typeof raw !== 'object') throw new Error('This file is not a FitCheck backup.');
    var incoming = raw.app === 'FitCheck' && raw.state ? raw.state : raw;
    var incomingHistory = incoming && (incoming.workoutHistory || incoming.logs);
    if (!incoming || typeof incoming !== 'object' || (!incoming.program && !Array.isArray(incomingHistory))) {
      throw new Error('No FitCheck program or history found in this file.');
    }
    var next = sanitizeState(incoming);
    state = next;
    save();
    return state;
  }

  FC.store = {
    uid: uid,
    defaultState: defaultState,
    load: load,
    save: save,
    get: get,
    replace: replace,
    reset: reset,
    applyTheme: applyTheme,
    setTheme: setTheme,
    setUnits: setUnits,
    isDeload: isDeload,
    setDeload: setDeload,
    deloadSets: deloadSets,
    deloadWeightKg: deloadWeightKg,
    consecutiveTrainingWeeks: consecutiveTrainingWeeks,
    supersetRanges: supersetRanges,
    getCustomExercises: getCustomExercises,
    customExerciseById: customExerciseById,
    addCustomExercise: addCustomExercise,
    updateCustomExercise: updateCustomExercise,
    deleteCustomExercise: deleteCustomExercise,
    kgToLb: kgToLb,
    lbToKg: lbToKg,
    toDisplayWeight: toDisplayWeight,
    toKg: toKg,
    formatWeight: formatWeight,
    formatVolume: formatVolume,
    incrementKg: incrementKg,
    round: round,
    clamp: clamp,
    num: num,
    programVolume: programVolume,
    volumeZone: volumeZone,
    plannedSets: plannedSets,
    lastEntryForExercise: lastEntryForExercise,
    isWorkingSet: isWorkingSet,
    workingSets: workingSets,
    setVolume: setVolume,
    estimated1RM: estimated1RM,
    bestE1rm: bestE1rm,
    topSet: topSet,
    heaviestSet: heaviestSet,
    allSetsDone: allSetsDone,
    hitTopRange: hitTopRange,
    maxWeight: maxWeight,
    progressionFor: progressionFor,
    computePRs: computePRs,
    sortedLogsDesc: sortedLogsDesc,
    thisWeekLogs: thisWeekLogs,
    startOfWeek: startOfWeek,
    logVolume: logVolume,
    logSets: logSets,
    totalVolume: totalVolume,
    totalSets: totalSets,
    prSummary: prSummary,
    weeklySeries: weeklySeries,
    sessionStreak: sessionStreak,
    activityFactor: activityFactor,
    nutrition: nutrition,
    programWeek: programWeek,
    nextDay: nextDay,
    weekDayCompletion: weekDayCompletion,
    findSessionEntry: findSessionEntry,
    weeklyMuscleVolume: weeklyMuscleVolume,
    trackedExercises: trackedExercises,
    exerciseStrengthSeries: exerciseStrengthSeries,
    exerciseNote: exerciseNote,
    setExerciseNote: setExerciseNote,
    bodyweightSeries: bodyweightSeries,
    latestBodyweight: latestBodyweight,
    logBodyweight: logBodyweight,
    deleteBodyweight: deleteBodyweight,
    setChartExercise: setChartExercise,
    isBarbellExercise: isBarbellExercise,
    plateMath: plateMath,
    dateKey: dateKey,
    readDraft: readDraft,
    saveDraft: function () { return state.activeSession ? writeDraft(state.activeSession) : false; },
    clearDraft: removeDraft,
    loadSampleHistory: loadSampleHistory,
    exportPayload: exportPayload,
    importPayload: importPayload,
    clone: clone
  };
})();
