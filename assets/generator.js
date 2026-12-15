/* FitCheck — program generation from profile + split logic. */
(function () {
  'use strict';

  var FC = window.FC = window.FC || {};
  var D = FC.data;

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a += 0x6D2B79F5;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashSeed(text) {
    var h = 2166136261;
    for (var i = 0; i < text.length; i += 1) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function shuffle(list, rng) {
    var copy = list.slice();
    for (var i = copy.length - 1; i > 0; i -= 1) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function pickExercise(slot, profile, usedWeek, usedDay, rng) {
    var equipped = D.allExercises().filter(function (ex) {
      return ex.muscle === slot.muscle && D.equipmentAllows(profile.equipment, ex);
    });
    if (!equipped.length) {
      equipped = D.allExercises().filter(function (ex) { return ex.muscle === slot.muscle; });
    }
    if (!equipped.length) return null;

    var patterns = slot.patterns || [];
    var stages = [];

    // Most specific first, then progressively relax, always preferring fresh exercises.
    if (patterns.length) {
      stages.push(equipped.filter(function (ex) {
        return patterns.indexOf(ex.pattern) > -1 && ex.type === slot.type && !!!usedDay[ex.id] && !!!usedWeek[ex.id];
      }));
      stages.push(equipped.filter(function (ex) {
        return patterns.indexOf(ex.pattern) > -1 && !!!usedDay[ex.id] && !!!usedWeek[ex.id];
      }));
    }
    stages.push(equipped.filter(function (ex) {
      return ex.type === slot.type && !!!usedDay[ex.id] && !!!usedWeek[ex.id];
    }));
    stages.push(equipped.filter(function (ex) {
      return !!!usedDay[ex.id] && !!!usedWeek[ex.id];
    }));
    if (patterns.length) {
      stages.push(equipped.filter(function (ex) {
        return patterns.indexOf(ex.pattern) > -1 && !!!usedDay[ex.id];
      }));
    }
    stages.push(equipped.filter(function (ex) {
      return ex.type === slot.type && !!!usedDay[ex.id];
    }));
    stages.push(equipped.filter(function (ex) { return !!!usedDay[ex.id]; }));
    stages.push(equipped);

    for (var i = 0; i < stages.length; i += 1) {
      if (stages[i].length) return shuffle(stages[i], rng)[0];
    }
    return equipped[0];
  }

  function applyGoalToSlot(slot, goal, level, isPriority) {
    var compound = slot.type === 'compound';
    var reps = slot.reps.slice();
    var rir = goal.rir;
    var rest = slot.rest;

    if (goal.id === 'strength') {
      if (compound) {
        reps = [Math.max(3, reps[0] - 2), Math.max(6, reps[1] - 4)];
        rest += 60;
        rir = 1;
      } else {
        rir = 1;
      }
    } else if (goal.id === 'lose') {
      reps = [reps[0] + 2, reps[1] + 3];
      rest = Math.max(30, rest - 35);
      rir = 2;
    } else {
      rir = compound ? goal.rir : Math.max(1, goal.rir - 1);
    }

    if (reps[1] - reps[0] < 2) reps[1] = reps[0] + 2;

    var sets = slot.sets;
    if (!isPriority && level === 'experienced' && compound) {
      sets += 1;
    }

    return {
      sets: Math.min(5, sets),
      repMin: reps[0],
      repMax: reps[1],
      rir: rir,
      rest: Math.max(30, Math.min(300, rest))
    };
  }

  function makeProgramExercise(slot, selected, goal, level, isPriority) {
    var prescription = applyGoalToSlot(slot, goal, level, isPriority);
    return {
      id: FC.store.uid('ex'),
      exerciseId: selected.id,
      name: selected.name,
      muscle: selected.muscle,
      secondary: selected.secondary.slice(),
      primaryTarget: selected.primaryTarget,
      secondaryMuscles: (selected.secondaryMuscles || []).slice(),
      sets: prescription.sets,
      repMin: prescription.repMin,
      repMax: prescription.repMax,
      rir: prescription.rir,
      rest: prescription.rest,
      priority: !!isPriority,
      supersetNext: false
    };
  }

  function generate(profile, programName) {
    var split = D.recommendSplit(profile.days, profile.level);
    var goal = D.goalById(profile.goal);
    var seed = hashSeed([
      profile.level,
      profile.days,
      profile.equipment,
      profile.goal,
      profile.priority,
      (programName || '').trim(),
      Date.now(),
      Math.random()
    ].join('|'));
    var rng = mulberry32(seed);
    var usedWeek = Object.create(null);
    var days = [];

    split.keys.forEach(function (key, index) {
      var blueprint = D.BLUEPRINTS[key];
      if (!blueprint) return;
      var usedDay = Object.create(null);
      var day = {
        id: FC.store.uid('day'),
        name: blueprint.name,
        focus: blueprint.focus,
        exercises: []
      };

      blueprint.slots.forEach(function (slot) {
        var selected = pickExercise(slot, profile, usedWeek, usedDay, rng);
        if (!selected) return;
        usedDay[selected.id] = true;
        usedWeek[selected.id] = true;
        day.exercises.push(makeProgramExercise(slot, selected, goal, profile.level, false));
      });

      days.push(day);
    });

    // Optional priority muscle: add extra isolation sets across two relevant days.
    if (profile.priority && days.length) {
      var prioritySlot = D.PRIORITY_SLOTS[profile.priority];
      if (prioritySlot) {
        var relevant = [];
        days.forEach(function (day, index) {
          var trainsIt = day.exercises.some(function (ex) { return ex.muscle === profile.priority; });
          if (trainsIt) relevant.push(index);
        });
        var targetDays = relevant.slice(0, 2);
        for (var di = 0; targetDays.length < 2 && di < days.length; di += 1) {
          if (targetDays.indexOf(di) === -1) targetDays.push(di);
        }
        targetDays.forEach(function (dayIndex) {
          var day = days[dayIndex];
          var usedDay = Object.create(null);
          day.exercises.forEach(function (ex) { usedDay[ex.id] = true; });
          var slot = {
            muscle: prioritySlot.muscle,
            patterns: prioritySlot.patterns,
            type: prioritySlot.type,
            sets: profile.level === 'experienced' ? 3 : 2,
            reps: prioritySlot.reps,
            rest: prioritySlot.rest
          };
          var selected = pickExercise(slot, profile, usedWeek, usedDay, rng);
          if (!selected) return;
          usedDay[selected.id] = true;
          usedWeek[selected.id] = true;
          day.exercises.push(makeProgramExercise(slot, selected, goal, profile.level, true));
        });
      }
    }

    var fallbackName = {
      muscle: 'Hypertrophy Block',
      lose: 'Recomposition Block',
      gain: 'Mass Block',
      strength: 'Strength Block'
    }[goal.id] || 'Training Block';

    return {
      id: FC.store.uid('program'),
      name: (programName && programName.trim()) || fallbackName,
      splitId: split.id,
      splitName: split.name,
      createdAt: new Date().toISOString(),
      days: days
    };
  }

  FC.generator = { generate: generate, recommendSplit: D.recommendSplit };
})();
