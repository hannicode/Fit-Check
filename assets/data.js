/* FitCheck — exercise library, muscle groups, training presets, split logic. */
(function () {
  'use strict';

  window.FC = window.FC || {};

  var MUSCLES = [
    { id: 'chest', name: 'Chest', min: 10, max: 20 },
    { id: 'back', name: 'Back', min: 10, max: 22 },
    { id: 'shoulders', name: 'Shoulders', min: 8, max: 20 },
    { id: 'biceps', name: 'Biceps', min: 8, max: 16 },
    { id: 'triceps', name: 'Triceps', min: 8, max: 16 },
    { id: 'quads', name: 'Quads', min: 10, max: 20 },
    { id: 'hamstrings', name: 'Hamstrings', min: 8, max: 16 },
    { id: 'glutes', name: 'Glutes', min: 8, max: 16 },
    { id: 'calves', name: 'Calves', min: 8, max: 16 },
    { id: 'abs', name: 'Abs', min: 8, max: 16 }
  ];

  var MUSCLE_MAP = {};
  MUSCLES.forEach(function (m) { MUSCLE_MAP[m.id] = m; });

  function muscleName(id) {
    return MUSCLE_MAP[id] ? MUSCLE_MAP[id].name : (id || 'Other');
  }

  /*
   * Anatomical sub-groups. Every exercise has a parent muscleGroup and one
   * primaryTarget from the matching list below, plus optional secondary
   * sub-muscles that also receive stimulus.
   */
  var SUB_MUSCLES = {
    chest: [
      { id: 'chest-upper', name: 'Upper Chest' },
      { id: 'chest-mid', name: 'Mid Chest' },
      { id: 'chest-lower', name: 'Lower Chest' }
    ],
    back: [
      { id: 'back-lats', name: 'Lats' },
      { id: 'back-upper', name: 'Upper Back' },
      { id: 'back-mid', name: 'Mid Back' },
      { id: 'back-lower', name: 'Lower Back' }
    ],
    shoulders: [
      { id: 'shoulders-front', name: 'Front Delt' },
      { id: 'shoulders-side', name: 'Side Delt' },
      { id: 'shoulders-rear', name: 'Rear Delt' }
    ],
    biceps: [
      { id: 'biceps-long', name: 'Biceps Long Head' },
      { id: 'biceps-short', name: 'Biceps Short Head' },
      { id: 'biceps-brachialis', name: 'Brachialis / Forearms' }
    ],
    triceps: [
      { id: 'triceps-long', name: 'Triceps Long Head' },
      { id: 'triceps-lateral', name: 'Triceps Lateral / Medial' }
    ],
    quads: [{ id: 'quads', name: 'Quads' }],
    hamstrings: [{ id: 'hamstrings', name: 'Hamstrings' }],
    glutes: [{ id: 'glutes', name: 'Glutes' }],
    calves: [{ id: 'calves', name: 'Calves' }],
    abs: [{ id: 'abs', name: 'Abs / Core' }]
  };

  var SUB_MUSCLE_MAP = {};
  Object.keys(SUB_MUSCLES).forEach(function (parent) {
    SUB_MUSCLES[parent].forEach(function (sub) {
      SUB_MUSCLE_MAP[sub.id] = { id: sub.id, name: sub.name, parent: parent };
    });
  });

  function subMusclesFor(parent) {
    return SUB_MUSCLES[parent] || [];
  }

  function subMuscleById(id) {
    return SUB_MUSCLE_MAP[id] || null;
  }

  function subMuscleName(id) {
    return SUB_MUSCLE_MAP[id] ? SUB_MUSCLE_MAP[id].name : '';
  }

  function subMuscleParent(id) {
    return SUB_MUSCLE_MAP[id] ? SUB_MUSCLE_MAP[id].parent : '';
  }

  /*
   * Built-in anatomical tags: [primaryTarget, secondaryMuscles].
   * Secondary entries receive half-set stimulus in the volume telemetry.
   */
  var EXERCISE_TARGETS = {
    'bb-bench': ['chest-mid', ['shoulders-front', 'triceps-lateral']],
    'db-bench': ['chest-mid', ['shoulders-front', 'triceps-lateral']],
    'incline-bb': ['chest-upper', ['shoulders-front', 'triceps-lateral']],
    'incline-db': ['chest-upper', ['shoulders-front', 'triceps-lateral']],
    'machine-press': ['chest-mid', ['triceps-lateral']],
    'cable-fly': ['chest-mid', ['chest-lower']],
    'pec-deck': ['chest-mid', []],
    'db-fly': ['chest-mid', ['chest-lower']],
    'pushup': ['chest-mid', ['shoulders-front', 'triceps-lateral']],
    'incline-pushup': ['chest-upper', ['shoulders-front', 'triceps-lateral']],
    'ring-dip': ['chest-lower', ['triceps-lateral', 'shoulders-front']],

    'pullup': ['back-lats', ['back-mid', 'biceps-short']],
    'chinup': ['back-lats', ['biceps-short', 'biceps-long']],
    'lat-pulldown': ['back-lats', ['back-mid', 'biceps-short']],
    'bb-row': ['back-upper', ['back-lats', 'shoulders-rear', 'biceps-short']],
    'db-row': ['back-lats', ['back-mid', 'shoulders-rear', 'biceps-short']],
    'seated-cable-row': ['back-mid', ['back-lats', 'shoulders-rear', 'biceps-short']],
    'chest-supported-row': ['back-mid', ['back-upper', 'shoulders-rear', 'biceps-short']],
    'tbar-row': ['back-upper', ['back-lats', 'shoulders-rear', 'biceps-short']],
    'machine-row': ['back-mid', ['back-lats', 'shoulders-rear', 'biceps-short']],
    'inverted-row': ['back-mid', ['shoulders-rear', 'biceps-short']],
    'backpack-row': ['back-mid', ['back-lats', 'biceps-short', 'shoulders-rear']],
    'straight-arm-pulldown': ['back-lats', []],
    'db-pullover': ['back-lats', ['chest-mid']],
    'superman': ['back-lower', ['glutes']],

    'ohp-bb': ['shoulders-front', ['shoulders-side', 'triceps-lateral']],
    'db-shoulder-press': ['shoulders-front', ['shoulders-side', 'triceps-lateral']],
    'machine-shoulder-press': ['shoulders-front', ['shoulders-side', 'triceps-lateral']],
    'lateral-raise-db': ['shoulders-side', []],
    'cable-lateral': ['shoulders-side', []],
    'rear-delt-fly-db': ['shoulders-rear', ['back-mid']],
    'face-pull': ['shoulders-rear', ['back-upper', 'back-mid']],
    'pike-pushup': ['shoulders-front', ['triceps-lateral']],
    'prone-y-raise': ['shoulders-rear', ['back-upper', 'back-mid']],

    'bb-curl': ['biceps-long', []],
    'db-curl': ['biceps-short', []],
    'hammer-curl': ['biceps-brachialis', []],
    'incline-db-curl': ['biceps-long', []],
    'cable-curl': ['biceps-short', []],
    'preacher-curl': ['biceps-short', []],
    'towel-curl': ['biceps-brachialis', []],

    'close-grip-bench': ['triceps-lateral', ['chest-mid', 'shoulders-front']],
    'triceps-pushdown': ['triceps-lateral', []],
    'overhead-cable-ext': ['triceps-long', []],
    'db-overhead-ext': ['triceps-long', []],
    'skullcrusher': ['triceps-long', []],
    'bench-dip': ['triceps-lateral', ['chest-lower', 'shoulders-front']],
    'diamond-pushup': ['triceps-lateral', ['chest-mid', 'shoulders-front']],
    'kickback': ['triceps-lateral', []],

    'back-squat': ['quads', ['glutes', 'hamstrings', 'back-lower']],
    'front-squat': ['quads', ['glutes', 'abs']],
    'leg-press': ['quads', ['glutes', 'hamstrings']],
    'hack-squat': ['quads', ['glutes']],
    'goblet-squat': ['quads', ['glutes', 'abs']],
    'db-lunge': ['quads', ['glutes', 'hamstrings']],
    'split-squat': ['quads', ['glutes']],
    'bulgarian-split': ['quads', ['glutes']],
    'leg-extension': ['quads', []],
    'bw-squat': ['quads', ['glutes']],
    'reverse-lunge': ['quads', ['glutes', 'hamstrings']],
    'sissy-squat': ['quads', []],

    'bb-rdl': ['hamstrings', ['glutes', 'back-lower']],
    'db-rdl': ['hamstrings', ['glutes']],
    'leg-curl': ['hamstrings', []],
    'seated-leg-curl': ['hamstrings', []],
    'good-morning': ['hamstrings', ['glutes', 'back-lower']],
    'single-leg-rdl': ['hamstrings', ['glutes']],
    'nordic-curl': ['hamstrings', []],
    'glute-ham-raise': ['hamstrings', ['glutes']],
    'bw-single-leg-rdl': ['hamstrings', ['glutes']],
    'sliding-leg-curl': ['hamstrings', []],

    'hip-thrust': ['glutes', ['hamstrings']],
    'db-hip-thrust': ['glutes', ['hamstrings']],
    'glute-bridge': ['glutes', ['hamstrings']],
    'single-leg-glute-bridge': ['glutes', ['hamstrings']],
    'cable-kickback': ['glutes', []],
    'db-sumo-deadlift': ['glutes', ['hamstrings', 'quads']],
    'back-extension': ['glutes', ['hamstrings', 'back-lower']],

    'standing-calf': ['calves', []],
    'seated-calf': ['calves', []],
    'db-calf-raise': ['calves', []],
    'single-leg-calf-raise': ['calves', []],

    'cable-crunch': ['abs', []],
    'hanging-leg-raise': ['abs', []],
    'ab-wheel': ['abs', []],
    'plank': ['abs', []],
    'dead-bug': ['abs', []],
    'russian-twist': ['abs', []],
    'lying-leg-raise': ['abs', []],
    'side-plank': ['abs', []],
    'db-side-bend': ['abs', []]
  };

  /*
   * Exercise entries:
   * equip = minimum equipment needed: gym | dumbbell | bodyweight
   * type  = compound | isolation
   * pattern = movement family used by the generator and swap suggestions
   */
  var EXERCISES = [
    /* Chest */
    { id: 'bb-bench', name: 'Barbell Bench Press', muscle: 'chest', secondary: ['shoulders', 'triceps'], equip: 'gym', pattern: 'horiz-push', type: 'compound', note: 'Primary horizontal press. Keep shoulder blades set and bar path consistent.' },
    { id: 'db-bench', name: 'Dumbbell Bench Press', muscle: 'chest', secondary: ['shoulders', 'triceps'], equip: 'dumbbell', pattern: 'horiz-push', type: 'compound', note: 'Neutral or slight incline. A deep, controlled stretch.' },
    { id: 'incline-bb', name: 'Incline Barbell Press', muscle: 'chest', secondary: ['shoulders', 'triceps'], equip: 'gym', pattern: 'incline-push', type: 'compound', note: 'Upper-chest bias. Elbows around 45 degrees.' },
    { id: 'incline-db', name: 'Incline Dumbbell Press', muscle: 'chest', secondary: ['shoulders', 'triceps'], equip: 'dumbbell', pattern: 'incline-push', type: 'compound', note: 'Upper-chest bias with a longer range of motion.' },
    { id: 'machine-press', name: 'Chest Press Machine', muscle: 'chest', secondary: ['triceps'], equip: 'gym', pattern: 'horiz-push', type: 'compound', note: 'Stable press for adding quality volume.' },
    { id: 'cable-fly', name: 'Cable Fly', muscle: 'chest', secondary: [], equip: 'gym', pattern: 'fly', type: 'isolation', note: 'Bring hands together without shrugging. Control the return.' },
    { id: 'pec-deck', name: 'Pec Deck', muscle: 'chest', secondary: [], equip: 'gym', pattern: 'fly', type: 'isolation', note: 'Fixed-path adduction. Pause briefly at peak contraction.' },
    { id: 'db-fly', name: 'Dumbbell Fly', muscle: 'chest', secondary: [], equip: 'dumbbell', pattern: 'fly', type: 'isolation', note: 'Soft elbows, moderate load, stop at a comfortable stretch.' },
    { id: 'pushup', name: 'Push-Up', muscle: 'chest', secondary: ['shoulders', 'triceps'], equip: 'bodyweight', pattern: 'horiz-push', type: 'compound', note: 'Elevate hands or feet to adjust difficulty.' },
    { id: 'incline-pushup', name: 'Incline Push-Up', muscle: 'chest', secondary: ['shoulders', 'triceps'], equip: 'bodyweight', pattern: 'incline-push', type: 'compound', note: 'Hands on a bench or step. Easier angle, same pressing pattern.' },
    { id: 'ring-dip', name: 'Dip', muscle: 'chest', secondary: ['triceps', 'shoulders'], equip: 'bodyweight', pattern: 'dip', type: 'compound', note: 'Lean forward for chest emphasis; stay tall for triceps.' },

    /* Back */
    { id: 'pullup', name: 'Pull-Up', muscle: 'back', secondary: ['biceps'], equip: 'bodyweight', pattern: 'vertical-pull', type: 'compound', note: 'Requires a bar. Use bands or a slow negative if needed.' },
    { id: 'chinup', name: 'Chin-Up', muscle: 'back', secondary: ['biceps'], equip: 'bodyweight', pattern: 'vertical-pull', type: 'compound', note: 'Supinated grip adds biceps work.' },
    { id: 'lat-pulldown', name: 'Lat Pulldown', muscle: 'back', secondary: ['biceps'], equip: 'gym', pattern: 'vertical-pull', type: 'compound', note: 'Drive elbows to the ribs; avoid leaning back excessively.' },
    { id: 'bb-row', name: 'Barbell Row', muscle: 'back', secondary: ['biceps', 'hamstrings'], equip: 'gym', pattern: 'horiz-row', type: 'compound', note: 'Hinge and row to the lower ribs. Keep the torso braced.' },
    { id: 'db-row', name: 'One-Arm Dumbbell Row', muscle: 'back', secondary: ['biceps'], equip: 'dumbbell', pattern: 'horiz-row', type: 'compound', note: 'Long range, rib-to-hip path, minimal torso rotation.' },
    { id: 'seated-cable-row', name: 'Seated Cable Row', muscle: 'back', secondary: ['biceps'], equip: 'gym', pattern: 'horiz-row', type: 'compound', note: 'Sit tall and pull to the sternum. Let the shoulder blades move.' },
    { id: 'chest-supported-row', name: 'Chest-Supported Row', muscle: 'back', secondary: ['biceps'], equip: 'dumbbell', pattern: 'horiz-row', type: 'compound', note: 'Support removes lower-back fatigue from the equation.' },
    { id: 'tbar-row', name: 'T-Bar Row', muscle: 'back', secondary: ['biceps'], equip: 'gym', pattern: 'horiz-row', type: 'compound', note: 'Heavy mid-back row. Keep the spine neutral.' },
    { id: 'machine-row', name: 'Machine Row', muscle: 'back', secondary: ['biceps'], equip: 'gym', pattern: 'horiz-row', type: 'compound', note: 'Stable row for high-quality volume.' },
    { id: 'inverted-row', name: 'Inverted Row', muscle: 'back', secondary: ['biceps'], equip: 'bodyweight', pattern: 'horiz-row', type: 'compound', note: 'Use a table or low bar. Raise feet to progress.' },
    { id: 'backpack-row', name: 'Backpack Row', muscle: 'back', secondary: ['biceps'], equip: 'bodyweight', pattern: 'horiz-row', type: 'compound', note: 'Loaded backpack or household weight. Hinge and row.' },
    { id: 'straight-arm-pulldown', name: 'Straight-Arm Pulldown', muscle: 'back', secondary: [], equip: 'gym', pattern: 'straight-arm', type: 'isolation', note: 'Keep elbows nearly straight; feel the lats lengthen and contract.' },
    { id: 'db-pullover', name: 'Dumbbell Pullover', muscle: 'back', secondary: ['chest'], equip: 'dumbbell', pattern: 'straight-arm', type: 'isolation', note: 'A long lat stretch. Keep the ribcage controlled.' },
    { id: 'superman', name: 'Superman Hold', muscle: 'back', secondary: ['glutes'], equip: 'bodyweight', pattern: 'extension', type: 'isolation', note: 'Lift chest and thighs, hold, then lower slowly.' }
  ];

  /* Arms, shoulders, legs and core */
  EXERCISES = EXERCISES.concat([
    { id: 'ohp-bb', name: 'Standing Overhead Press', muscle: 'shoulders', secondary: ['triceps', 'abs'], equip: 'gym', pattern: 'vertical-push', type: 'compound', note: 'Brace the trunk and press overhead without arching the lower back.' },
    { id: 'db-shoulder-press', name: 'Dumbbell Shoulder Press', muscle: 'shoulders', secondary: ['triceps'], equip: 'dumbbell', pattern: 'vertical-push', type: 'compound', note: 'Seated or standing. Press in a natural arc.' },
    { id: 'machine-shoulder-press', name: 'Machine Shoulder Press', muscle: 'shoulders', secondary: ['triceps'], equip: 'gym', pattern: 'vertical-push', type: 'compound', note: 'Fixed path, easy to push close to failure safely.' },
    { id: 'lateral-raise-db', name: 'Dumbbell Lateral Raise', muscle: 'shoulders', secondary: [], equip: 'dumbbell', pattern: 'lateral-raise', type: 'isolation', note: 'Lead with the elbow. Light load, strict tempo.' },
    { id: 'cable-lateral', name: 'Cable Lateral Raise', muscle: 'shoulders', secondary: [], equip: 'gym', pattern: 'lateral-raise', type: 'isolation', note: 'Constant tension side delt work.' },
    { id: 'rear-delt-fly-db', name: 'Dumbbell Rear Delt Fly', muscle: 'shoulders', secondary: ['back'], equip: 'dumbbell', pattern: 'rear-delt', type: 'isolation', note: 'Hinge over and sweep wide. Keep the neck relaxed.' },
    { id: 'face-pull', name: 'Cable Face Pull', muscle: 'shoulders', secondary: ['back'], equip: 'gym', pattern: 'rear-delt', type: 'isolation', note: 'Pull toward the forehead with external rotation.' },
    { id: 'pike-pushup', name: 'Pike Push-Up', muscle: 'shoulders', secondary: ['triceps'], equip: 'bodyweight', pattern: 'vertical-push', type: 'compound', note: 'Hips high, head toward the floor. Elevate feet to progress.' },
    { id: 'prone-y-raise', name: 'Prone Y-Raise', muscle: 'shoulders', secondary: ['back'], equip: 'bodyweight', pattern: 'rear-delt', type: 'isolation', note: 'Lie face down and lift the arms into a Y. Squeeze the mid-back.' },
    { id: 'bb-curl', name: 'Barbell Curl', muscle: 'biceps', secondary: [], equip: 'gym', pattern: 'curl', type: 'isolation', note: 'Elbows pinned near the ribs. No torso swing.' },
    { id: 'db-curl', name: 'Dumbbell Curl', muscle: 'biceps', secondary: [], equip: 'dumbbell', pattern: 'curl', type: 'isolation', note: 'Supinate as you curl. Control the lowering phase.' },
    { id: 'hammer-curl', name: 'Hammer Curl', muscle: 'biceps', secondary: [], equip: 'dumbbell', pattern: 'hammer-curl', type: 'isolation', note: 'Neutral grip targets the brachialis and forearm.' },
    { id: 'incline-db-curl', name: 'Incline Dumbbell Curl', muscle: 'biceps', secondary: [], equip: 'dumbbell', pattern: 'curl', type: 'isolation', note: 'Shoulders back for a longer biceps stretch.' },
    { id: 'cable-curl', name: 'Cable Curl', muscle: 'biceps', secondary: [], equip: 'gym', pattern: 'curl', type: 'isolation', note: 'Constant tension curl. Keep the upper arm still.' },
    { id: 'preacher-curl', name: 'Preacher Curl', muscle: 'biceps', secondary: [], equip: 'gym', pattern: 'curl', type: 'isolation', note: 'Strict curl with the upper arm supported.' },
    { id: 'towel-curl', name: 'Towel Isometric Curl', muscle: 'biceps', secondary: [], equip: 'bodyweight', pattern: 'curl', type: 'isolation', note: 'Pull against a towel under one foot. Hold hard for time, then switch.' },
    { id: 'close-grip-bench', name: 'Close-Grip Bench Press', muscle: 'triceps', secondary: ['chest', 'shoulders'], equip: 'gym', pattern: 'triceps-compound', type: 'compound', note: 'Shoulder-width grip; elbows track close to the body.' },
    { id: 'triceps-pushdown', name: 'Cable Triceps Pushdown', muscle: 'triceps', secondary: [], equip: 'gym', pattern: 'pushdown', type: 'isolation', note: 'Lock the elbows in place and extend fully.' },
    { id: 'overhead-cable-ext', name: 'Overhead Cable Extension', muscle: 'triceps', secondary: [], equip: 'gym', pattern: 'overhead-ext', type: 'isolation', note: 'Long-head bias. Keep the elbows narrow.' },
    { id: 'db-overhead-ext', name: 'Dumbbell Overhead Extension', muscle: 'triceps', secondary: [], equip: 'dumbbell', pattern: 'overhead-ext', type: 'isolation', note: 'Both hands on one dumbbell; keep ribs down.' },
    { id: 'skullcrusher', name: 'Skull Crusher', muscle: 'triceps', secondary: [], equip: 'gym', pattern: 'overhead-ext', type: 'isolation', note: 'Lower toward the forehead or just behind the head.' },
    { id: 'bench-dip', name: 'Bench Dip', muscle: 'triceps', secondary: ['chest', 'shoulders'], equip: 'bodyweight', pattern: 'dip', type: 'compound', note: 'Keep hips close to the bench. Add load on the lap to progress.' },
    { id: 'diamond-pushup', name: 'Diamond Push-Up', muscle: 'triceps', secondary: ['chest', 'shoulders'], equip: 'bodyweight', pattern: 'pushdown', type: 'compound', note: 'Hands close together; elbows stay near the ribs.' },
    { id: 'kickback', name: 'Dumbbell Kickback', muscle: 'triceps', secondary: [], equip: 'dumbbell', pattern: 'kickback', type: 'isolation', note: 'Hinge, pin the elbow high, and extend without swinging.' }
  ]);

  EXERCISES = EXERCISES.concat([
    { id: 'back-squat', name: 'Barbell Back Squat', muscle: 'quads', secondary: ['glutes', 'hamstrings'], equip: 'gym', pattern: 'squat', type: 'compound', note: 'Brace, sit between the hips, and drive the floor away.' },
    { id: 'front-squat', name: 'Front Squat', muscle: 'quads', secondary: ['glutes', 'abs'], equip: 'gym', pattern: 'squat', type: 'compound', note: 'More upright torso and a strong quad bias.' },
    { id: 'leg-press', name: 'Leg Press', muscle: 'quads', secondary: ['glutes'], equip: 'gym', pattern: 'leg-press', type: 'compound', note: 'Control depth. Do not let the lower back round.' },
    { id: 'hack-squat', name: 'Hack Squat', muscle: 'quads', secondary: ['glutes'], equip: 'gym', pattern: 'squat', type: 'compound', note: 'Machine squat for high quad volume with a stable torso.' },
    { id: 'goblet-squat', name: 'Goblet Squat', muscle: 'quads', secondary: ['glutes'], equip: 'dumbbell', pattern: 'squat', type: 'compound', note: 'Hold a dumbbell at the chest. Great for depth and bracing.' },
    { id: 'db-lunge', name: 'Dumbbell Lunge', muscle: 'quads', secondary: ['glutes', 'hamstrings'], equip: 'dumbbell', pattern: 'lunge', type: 'compound', note: 'Step down and drive through the front foot.' },
    { id: 'split-squat', name: 'Split Squat', muscle: 'quads', secondary: ['glutes'], equip: 'dumbbell', pattern: 'lunge', type: 'compound', note: 'Rear foot planted. Keep most of the load on the front leg.' },
    { id: 'bulgarian-split', name: 'Bulgarian Split Squat', muscle: 'quads', secondary: ['glutes'], equip: 'dumbbell', pattern: 'lunge', type: 'compound', note: 'Rear foot elevated. Expect a strong stretch and glute demand.' },
    { id: 'leg-extension', name: 'Leg Extension', muscle: 'quads', secondary: [], equip: 'gym', pattern: 'knee-ext', type: 'isolation', note: 'Quad isolation. Pause at the top without kicking.' },
    { id: 'bw-squat', name: 'Bodyweight Squat', muscle: 'quads', secondary: ['glutes'], equip: 'bodyweight', pattern: 'squat', type: 'compound', note: 'Use a slow tempo or a loaded backpack to progress.' },
    { id: 'reverse-lunge', name: 'Reverse Lunge', muscle: 'quads', secondary: ['glutes', 'hamstrings'], equip: 'bodyweight', pattern: 'lunge', type: 'compound', note: 'Step back, keep the torso tall, drive through the front foot.' },
    { id: 'sissy-squat', name: 'Sissy Squat', muscle: 'quads', secondary: [], equip: 'bodyweight', pattern: 'knee-ext', type: 'isolation', note: 'Hold support, lean back with knees forward. Knee-friendly only if pain-free.' },
    { id: 'bb-rdl', name: 'Barbell Romanian Deadlift', muscle: 'hamstrings', secondary: ['glutes', 'back'], equip: 'gym', pattern: 'hinge', type: 'compound', note: 'Push hips back, keep the bar close, stop at a strong hamstring stretch.' },
    { id: 'db-rdl', name: 'Dumbbell Romanian Deadlift', muscle: 'hamstrings', secondary: ['glutes'], equip: 'dumbbell', pattern: 'hinge', type: 'compound', note: 'Slow eccentric. Keep the spine long.' },
    { id: 'leg-curl', name: 'Lying Leg Curl', muscle: 'hamstrings', secondary: [], equip: 'gym', pattern: 'knee-flex', type: 'isolation', note: 'Curl with control; avoid lifting the hips.' },
    { id: 'seated-leg-curl', name: 'Seated Leg Curl', muscle: 'hamstrings', secondary: [], equip: 'gym', pattern: 'knee-flex', type: 'isolation', note: 'Seated hip flexion creates a longer hamstring position.' },
    { id: 'good-morning', name: 'Good Morning', muscle: 'hamstrings', secondary: ['glutes', 'back'], equip: 'gym', pattern: 'hinge', type: 'compound', note: 'Light-to-moderate load; hinge with a braced spine.' },
    { id: 'single-leg-rdl', name: 'Single-Leg Dumbbell RDL', muscle: 'hamstrings', secondary: ['glutes'], equip: 'dumbbell', pattern: 'hinge', type: 'compound', note: 'Hinge over one leg. Keep the hips square.' },
    { id: 'nordic-curl', name: 'Nordic Hamstring Curl', muscle: 'hamstrings', secondary: [], equip: 'bodyweight', pattern: 'knee-flex', type: 'isolation', note: 'Anchor the ankles. Lower as slowly as possible.' },
    { id: 'glute-ham-raise', name: 'Glute-Ham Raise', muscle: 'hamstrings', secondary: ['glutes'], equip: 'gym', pattern: 'knee-flex', type: 'isolation', note: 'Hip-hinge and knee-flex combined. Very demanding.' },
    { id: 'bw-single-leg-rdl', name: 'Single-Leg RDL', muscle: 'hamstrings', secondary: ['glutes'], equip: 'bodyweight', pattern: 'hinge', type: 'compound', note: 'Bodyweight hinge for balance and hamstring control.' },
    { id: 'sliding-leg-curl', name: 'Sliding Leg Curl', muscle: 'hamstrings', secondary: [], equip: 'bodyweight', pattern: 'knee-flex', type: 'isolation', note: 'Heels on sliders or a towel. Lift hips and curl the heels in.' },
    { id: 'hip-thrust', name: 'Barbell Hip Thrust', muscle: 'glutes', secondary: ['hamstrings'], equip: 'gym', pattern: 'hip-ext', type: 'compound', note: 'Ribs down, chin tucked, squeeze at the top.' },
    { id: 'db-hip-thrust', name: 'Dumbbell Hip Thrust', muscle: 'glutes', secondary: ['hamstrings'], equip: 'dumbbell', pattern: 'hip-ext', type: 'compound', note: 'Shoulders on a bench, dumbbell across the hips.' },
    { id: 'glute-bridge', name: 'Glute Bridge', muscle: 'glutes', secondary: ['hamstrings'], equip: 'bodyweight', pattern: 'hip-ext', type: 'isolation', note: 'Pause and squeeze at lockout. Progress to single-leg.' },
    { id: 'single-leg-glute-bridge', name: 'Single-Leg Glute Bridge', muscle: 'glutes', secondary: ['hamstrings'], equip: 'bodyweight', pattern: 'hip-ext', type: 'isolation', note: 'Keep the hips level. Drive through the heel.' },
    { id: 'cable-kickback', name: 'Cable Glute Kickback', muscle: 'glutes', secondary: [], equip: 'gym', pattern: 'hip-ext', type: 'isolation', note: 'Small range, strict squeeze. Avoid arching the lower back.' },
    { id: 'db-sumo-deadlift', name: 'Dumbbell Sumo Deadlift', muscle: 'glutes', secondary: ['hamstrings', 'quads'], equip: 'dumbbell', pattern: 'hinge', type: 'compound', note: 'Wide stance, knees out, drive the hips through.' },
    { id: 'back-extension', name: 'Back Extension', muscle: 'glutes', secondary: ['hamstrings', 'back'], equip: 'gym', pattern: 'hip-ext', type: 'isolation', note: 'Extend from the hips, not by cranking the spine.' },
    { id: 'standing-calf', name: 'Standing Calf Raise', muscle: 'calves', secondary: [], equip: 'gym', pattern: 'calf', type: 'isolation', note: 'Full stretch at the bottom, pause at the top.' },
    { id: 'seated-calf', name: 'Seated Calf Raise', muscle: 'calves', secondary: [], equip: 'gym', pattern: 'calf', type: 'isolation', note: 'Bent knee targets the soleus.' },
    { id: 'db-calf-raise', name: 'Dumbbell Calf Raise', muscle: 'calves', secondary: [], equip: 'dumbbell', pattern: 'calf', type: 'isolation', note: 'Use a step for full range. Hold a dumbbell on one side.' },
    { id: 'single-leg-calf-raise', name: 'Single-Leg Calf Raise', muscle: 'calves', secondary: [], equip: 'bodyweight', pattern: 'calf', type: 'isolation', note: 'Use a wall for balance and a step for range.' },
    { id: 'cable-crunch', name: 'Cable Crunch', muscle: 'abs', secondary: [], equip: 'gym', pattern: 'crunch', type: 'isolation', note: 'Curl the ribs toward the pelvis; hips stay fixed.' },
    { id: 'hanging-leg-raise', name: 'Hanging Leg Raise', muscle: 'abs', secondary: [], equip: 'bodyweight', pattern: 'leg-raise', type: 'isolation', note: 'Requires a bar. Curl the pelvis, not just the legs.' },
    { id: 'ab-wheel', name: 'Ab Wheel Rollout', muscle: 'abs', secondary: ['shoulders'], equip: 'bodyweight', pattern: 'roll-out', type: 'isolation', note: 'Brace hard and roll only as far as you can control.' },
    { id: 'plank', name: 'Plank', muscle: 'abs', secondary: [], equip: 'bodyweight', pattern: 'plank', type: 'isolation', note: 'Log seconds rather than reps if you prefer.' },
    { id: 'dead-bug', name: 'Dead Bug', muscle: 'abs', secondary: [], equip: 'bodyweight', pattern: 'anti-extension', type: 'isolation', note: 'Keep the lower back gently pressed down throughout.' },
    { id: 'russian-twist', name: 'Russian Twist', muscle: 'abs', secondary: [], equip: 'dumbbell', pattern: 'rotation', type: 'isolation', note: 'Rotate through the ribcage, not just the arms.' },
    { id: 'lying-leg-raise', name: 'Lying Leg Raise', muscle: 'abs', secondary: [], equip: 'bodyweight', pattern: 'leg-raise', type: 'isolation', note: 'Press the lower back down and lower slowly.' },
    { id: 'side-plank', name: 'Side Plank', muscle: 'abs', secondary: [], equip: 'bodyweight', pattern: 'anti-lateral', type: 'isolation', note: 'Stack the hips and shoulders. Log seconds if needed.' },
    { id: 'db-side-bend', name: 'Dumbbell Side Bend', muscle: 'abs', secondary: [], equip: 'dumbbell', pattern: 'lateral-flex', type: 'isolation', note: 'Small controlled range. Do not twist.' }
  ]);

  EXERCISES.forEach(function (ex) {
    var tags = EXERCISE_TARGETS[ex.id];
    var fallback = subMusclesFor(ex.muscle)[0];
    ex.primaryTarget = tags ? tags[0] : (fallback ? fallback.id : '');
    ex.secondaryMuscles = tags ? tags[1].slice() : [];
  });

  var EXERCISE_MAP = {};
  EXERCISES.forEach(function (ex) { EXERCISE_MAP[ex.id] = ex; });

  var CUSTOM_EXERCISES = [];
  var CUSTOM_MAP = {};

  function setCustomExercises(list) {
    CUSTOM_EXERCISES = Array.isArray(list) ? list.slice() : [];
    CUSTOM_MAP = {};
    CUSTOM_EXERCISES.forEach(function (ex) { CUSTOM_MAP[ex.id] = ex; });
  }

  function customExercises() { return CUSTOM_EXERCISES.slice(); }

  function allExercises() {
    return EXERCISES.concat(CUSTOM_EXERCISES).sort(function (a, b) {
      if (!!a.custom !== !!b.custom) return a.custom ? 1 : -1;
      return a.name.localeCompare(b.name);
    });
  }

  function exerciseById(id) { return EXERCISE_MAP[id] || CUSTOM_MAP[id] || null; }

  var EQUIPMENT = [
    { id: 'gym', name: 'Full Gym', short: 'Full Gym', desc: 'Barbells, racks, cables, machines and dumbbells.', note: 'Best ceiling for progressive overload.' },
    { id: 'dumbbell', name: 'Dumbbells Only', short: 'Dumbbells', desc: 'A pair of adjustable or fixed dumbbells, optional bench.', note: 'Enough load range for every muscle group.' },
    { id: 'bodyweight', name: 'Home / Bodyweight', short: 'Bodyweight', desc: 'Minimal kit, floor space and an optional pull-up bar.', note: 'Tempo, leverage and added backpack load.' }
  ];

  var LEVELS = [
    { id: 'beginner', name: 'Beginner', kicker: 'Formation', desc: 'New to structured training, or returning after a break. Foundational patterns, moderate volume, more room to recover.', detail: '3 sets per compound · 2 sets per isolation' },
    { id: 'experienced', name: 'Experienced / Intermediate', kicker: 'Refinement', desc: 'Consistent training for six months or more. Higher hypertrophy volume, targeted isolations and stricter progression.', detail: '+1 compound set per lift · more accessory volume' }
  ];

  var GOALS = [
    { id: 'muscle', name: 'Build Muscle', desc: 'Hypertrophy bias: 6–12 reps, 2 RIR, steady weekly volume.', long: 'The default hypertrophy bias. Compound lifts sit at 6–12 reps, isolations at 10–20, and progression is driven by adding reps before load.', rest: 0, reps: 0, rir: 2, calories: 33, protein: 1.8, surplus: 250, proteinLb: 1.0 },
    { id: 'lose', name: 'Lose Weight', desc: 'Higher-rep work, shorter rests, keep the muscle you have.', long: 'A higher-rep, shorter-rest bias that keeps sessions dense while preserving muscle in a calorie deficit. Protein is pushed higher.', rest: -35, reps: 2, rir: 2, calories: 27, protein: 2.1, surplus: -450, proteinLb: 1.0 },
    { id: 'gain', name: 'Gain Weight', desc: 'Compound-led overload with room for a recovery surplus.', long: 'A compound-led hypertrophy plan with moderate accessories. The calorie target includes a conservative surplus.', rest: 0, reps: 0, rir: 2, calories: 37, protein: 1.8, surplus: 450, proteinLb: 0.85 },
    { id: 'strength', name: 'Strength', desc: 'Heavier triples to sixes, longer rests, strict progression.', long: 'Compound lifts move into the 3–6 rep zone with longer rests and 1 RIR. Accessories keep joint and muscle volume in check.', rest: 60, reps: 0, rir: 1, calories: 34, protein: 1.8, surplus: 100, proteinLb: 0.9 }
  ];

  var PRIORITIES = [
    { id: '', name: 'No priority' },
    { id: 'chest', name: 'Chest' },
    { id: 'back', name: 'Back' },
    { id: 'shoulders', name: 'Shoulders' },
    { id: 'biceps', name: 'Biceps' },
    { id: 'triceps', name: 'Triceps' },
    { id: 'quads', name: 'Quads' },
    { id: 'hamstrings', name: 'Hamstrings' },
    { id: 'glutes', name: 'Glutes' },
    { id: 'calves', name: 'Calves' },
    { id: 'abs', name: 'Abs' }
  ];

  var THEMES = [
    { id: 'obsidian', name: 'Obsidian Telemetry', short: 'Obsidian', mode: 'Dark', note: 'Near-black canvas, signal-lime accents, quiet hairlines.', swatches: ['#0a0b0d', '#16191e', '#c9f25f', '#f3f4f6'] },
    { id: 'chalk', name: 'Chalk & Slate', short: 'Chalk', mode: 'Light', note: 'Paper-white surfaces, ink typography, slate-blue accent.', swatches: ['#f2f2ed', '#ffffff', '#234f70', '#14161a'] },
    { id: 'sand', name: 'Warm Sand', short: 'Sand', mode: 'Light', note: 'Warm neutrals and a terracotta accent. Softer, editorial.', swatches: ['#f1ebe0', '#faf6ed', '#a74a2b', '#221d16'] },
    { id: 'cobalt', name: 'Cobalt Lab', short: 'Cobalt', mode: 'Dark', note: 'Deep navy, electric blue data accents, clinical contrast.', swatches: ['#061120', '#102338', '#5c9dff', '#edf4ff'] }
  ];

  var THEME_MAP = {};
  THEMES.forEach(function (t) { THEME_MAP[t.id] = t; });

  /* ------------------------------------------------------------------------
     Day blueprints. Each slot is resolved against the exercise library.
     ------------------------------------------------------------------------ */
  var BLUEPRINTS = {
    'fb-a': {
      name: 'Full Body A',
      focus: 'Squat · Horizontal push · Row',
      slots: [
        { muscle: 'quads', patterns: ['squat'], type: 'compound', sets: 3, reps: [6, 10], rest: 150 },
        { muscle: 'chest', patterns: ['horiz-push'], type: 'compound', sets: 3, reps: [6, 10], rest: 150 },
        { muscle: 'back', patterns: ['horiz-row'], type: 'compound', sets: 3, reps: [8, 12], rest: 120 },
        { muscle: 'hamstrings', patterns: ['hinge'], type: 'compound', sets: 2, reps: [8, 12], rest: 120 },
        { muscle: 'shoulders', patterns: ['lateral-raise'], type: 'isolation', sets: 2, reps: [12, 20], rest: 60 },
        { muscle: 'biceps', patterns: ['curl'], type: 'isolation', sets: 2, reps: [10, 15], rest: 60 },
        { muscle: 'abs', patterns: [], type: 'isolation', sets: 2, reps: [10, 15], rest: 45 }
      ]
    },
    'fb-b': {
      name: 'Full Body B',
      focus: 'Hinge · Incline press · Vertical pull',
      slots: [
        { muscle: 'hamstrings', patterns: ['hinge'], type: 'compound', sets: 3, reps: [6, 10], rest: 150 },
        { muscle: 'chest', patterns: ['incline-push'], type: 'compound', sets: 3, reps: [8, 12], rest: 120 },
        { muscle: 'back', patterns: ['vertical-pull'], type: 'compound', sets: 3, reps: [8, 12], rest: 120 },
        { muscle: 'quads', patterns: ['lunge', 'leg-press'], type: 'compound', sets: 2, reps: [10, 15], rest: 90 },
        { muscle: 'triceps', patterns: ['pushdown', 'overhead-ext'], type: 'isolation', sets: 2, reps: [10, 15], rest: 60 },
        { muscle: 'calves', patterns: ['calf'], type: 'isolation', sets: 2, reps: [12, 20], rest: 45 },
        { muscle: 'abs', patterns: [], type: 'isolation', sets: 2, reps: [10, 15], rest: 45 }
      ]
    },
    'fb-c': {
      name: 'Full Body C',
      focus: 'Leg press · Overhead press · Row',
      slots: [
        { muscle: 'quads', patterns: ['leg-press', 'squat'], type: 'compound', sets: 3, reps: [10, 15], rest: 120 },
        { muscle: 'shoulders', patterns: ['vertical-push'], type: 'compound', sets: 3, reps: [8, 12], rest: 120 },
        { muscle: 'back', patterns: ['horiz-row'], type: 'compound', sets: 3, reps: [8, 12], rest: 120 },
        { muscle: 'chest', patterns: ['fly'], type: 'isolation', sets: 2, reps: [12, 15], rest: 60 },
        { muscle: 'glutes', patterns: ['hip-ext'], type: 'compound', sets: 2, reps: [10, 15], rest: 90 },
        { muscle: 'biceps', patterns: ['curl'], type: 'isolation', sets: 2, reps: [10, 15], rest: 60 },
        { muscle: 'abs', patterns: [], type: 'isolation', sets: 2, reps: [10, 15], rest: 45 }
      ]
    },
    'ul-upper-a': {
      name: 'Upper A',
      focus: 'Horizontal press · Vertical pull · Delts',
      slots: [
        { muscle: 'chest', patterns: ['horiz-push'], type: 'compound', sets: 3, reps: [6, 10], rest: 150 },
        { muscle: 'back', patterns: ['vertical-pull'], type: 'compound', sets: 3, reps: [8, 12], rest: 120 },
        { muscle: 'shoulders', patterns: ['vertical-push'], type: 'compound', sets: 3, reps: [8, 12], rest: 120 },
        { muscle: 'back', patterns: ['horiz-row'], type: 'compound', sets: 2, reps: [8, 12], rest: 120 },
        { muscle: 'shoulders', patterns: ['lateral-raise'], type: 'isolation', sets: 2, reps: [12, 20], rest: 60 },
        { muscle: 'biceps', patterns: ['curl'], type: 'isolation', sets: 2, reps: [10, 15], rest: 60 },
        { muscle: 'triceps', patterns: ['pushdown', 'overhead-ext'], type: 'isolation', sets: 2, reps: [10, 15], rest: 60 }
      ]
    },
    'ul-upper-b': {
      name: 'Upper B',
      focus: 'Incline press · Row · Arms',
      slots: [
        { muscle: 'chest', patterns: ['incline-push'], type: 'compound', sets: 3, reps: [8, 12], rest: 120 },
        { muscle: 'back', patterns: ['horiz-row'], type: 'compound', sets: 3, reps: [8, 12], rest: 120 },
        { muscle: 'shoulders', patterns: ['vertical-push'], type: 'compound', sets: 2, reps: [8, 12], rest: 120 },
        { muscle: 'back', patterns: ['straight-arm', 'vertical-pull'], type: 'isolation', sets: 2, reps: [10, 15], rest: 60 },
        { muscle: 'shoulders', patterns: ['rear-delt'], type: 'isolation', sets: 2, reps: [12, 20], rest: 60 },
        { muscle: 'biceps', patterns: ['curl'], type: 'isolation', sets: 2, reps: [10, 15], rest: 60 },
        { muscle: 'triceps', patterns: ['overhead-ext', 'pushdown'], type: 'isolation', sets: 2, reps: [10, 15], rest: 60 }
      ]
    },
    'ul-lower-a': {
      name: 'Lower A',
      focus: 'Squat · Hinge · Calves',
      slots: [
        { muscle: 'quads', patterns: ['squat'], type: 'compound', sets: 3, reps: [6, 10], rest: 150 },
        { muscle: 'hamstrings', patterns: ['hinge'], type: 'compound', sets: 3, reps: [8, 12], rest: 150 },
        { muscle: 'quads', patterns: ['leg-press', 'lunge'], type: 'compound', sets: 2, reps: [10, 15], rest: 120 },
        { muscle: 'hamstrings', patterns: ['knee-flex'], type: 'isolation', sets: 2, reps: [10, 15], rest: 60 },
        { muscle: 'glutes', patterns: ['hip-ext'], type: 'compound', sets: 2, reps: [8, 12], rest: 90 },
        { muscle: 'calves', patterns: ['calf'], type: 'isolation', sets: 2, reps: [12, 20], rest: 45 },
        { muscle: 'abs', patterns: [], type: 'isolation', sets: 2, reps: [10, 15], rest: 45 }
      ]
    },
    'ul-lower-b': {
      name: 'Lower B',
      focus: 'Hinge · Single leg · Glutes',
      slots: [
        { muscle: 'hamstrings', patterns: ['hinge'], type: 'compound', sets: 3, reps: [8, 12], rest: 150 },
        { muscle: 'quads', patterns: ['lunge', 'squat'], type: 'compound', sets: 3, reps: [8, 12], rest: 120 },
        { muscle: 'glutes', patterns: ['hip-ext'], type: 'compound', sets: 2, reps: [8, 12], rest: 90 },
        { muscle: 'quads', patterns: ['knee-ext'], type: 'isolation', sets: 2, reps: [12, 15], rest: 60 },
        { muscle: 'hamstrings', patterns: ['knee-flex'], type: 'isolation', sets: 2, reps: [10, 15], rest: 60 },
        { muscle: 'calves', patterns: ['calf'], type: 'isolation', sets: 2, reps: [12, 20], rest: 45 },
        { muscle: 'abs', patterns: [], type: 'isolation', sets: 2, reps: [10, 15], rest: 45 }
      ]
    },
    'ppl-push-a': {
      name: 'Push A',
      focus: 'Chest press · Incline · Triceps',
      slots: [
        { muscle: 'chest', patterns: ['horiz-push'], type: 'compound', sets: 3, reps: [6, 10], rest: 150 },
        { muscle: 'chest', patterns: ['incline-push'], type: 'compound', sets: 2, reps: [8, 12], rest: 120 },
        { muscle: 'shoulders', patterns: ['vertical-push'], type: 'compound', sets: 2, reps: [8, 12], rest: 120 },
        { muscle: 'shoulders', patterns: ['lateral-raise'], type: 'isolation', sets: 2, reps: [12, 20], rest: 60 },
        { muscle: 'triceps', patterns: ['pushdown'], type: 'isolation', sets: 2, reps: [10, 15], rest: 60 },
        { muscle: 'triceps', patterns: ['overhead-ext'], type: 'isolation', sets: 2, reps: [10, 15], rest: 60 }
      ]
    },
    'ppl-pull-a': {
      name: 'Pull A',
      focus: 'Vertical pull · Row · Biceps',
      slots: [
        { muscle: 'back', patterns: ['vertical-pull'], type: 'compound', sets: 3, reps: [8, 12], rest: 120 },
        { muscle: 'back', patterns: ['horiz-row'], type: 'compound', sets: 3, reps: [8, 12], rest: 120 },
        { muscle: 'back', patterns: ['straight-arm'], type: 'isolation', sets: 2, reps: [10, 15], rest: 60 },
        { muscle: 'shoulders', patterns: ['rear-delt'], type: 'isolation', sets: 2, reps: [12, 20], rest: 60 },
        { muscle: 'biceps', patterns: ['curl'], type: 'isolation', sets: 2, reps: [10, 15], rest: 60 },
        { muscle: 'biceps', patterns: ['hammer-curl'], type: 'isolation', sets: 2, reps: [10, 15], rest: 60 },
        { muscle: 'abs', patterns: [], type: 'isolation', sets: 2, reps: [10, 15], rest: 45 }
      ]
    },
    'ppl-legs-a': {
      name: 'Legs A',
      focus: 'Squat · Hinge · Glutes',
      slots: [
        { muscle: 'quads', patterns: ['squat'], type: 'compound', sets: 3, reps: [6, 10], rest: 150 },
        { muscle: 'hamstrings', patterns: ['hinge'], type: 'compound', sets: 3, reps: [8, 12], rest: 150 },
        { muscle: 'quads', patterns: ['leg-press', 'lunge'], type: 'compound', sets: 2, reps: [10, 15], rest: 120 },
        { muscle: 'hamstrings', patterns: ['knee-flex'], type: 'isolation', sets: 2, reps: [10, 15], rest: 60 },
        { muscle: 'glutes', patterns: ['hip-ext'], type: 'compound', sets: 2, reps: [8, 12], rest: 90 },
        { muscle: 'calves', patterns: ['calf'], type: 'isolation', sets: 2, reps: [12, 20], rest: 45 },
        { muscle: 'abs', patterns: [], type: 'isolation', sets: 2, reps: [10, 15], rest: 45 }
      ]
    },
    'ppl-push-b': {
      name: 'Push B',
      focus: 'Overhead press · Incline · Delts',
      slots: [
        { muscle: 'shoulders', patterns: ['vertical-push'], type: 'compound', sets: 3, reps: [6, 10], rest: 150 },
        { muscle: 'chest', patterns: ['incline-push'], type: 'compound', sets: 3, reps: [8, 12], rest: 120 },
        { muscle: 'chest', patterns: ['fly'], type: 'isolation', sets: 2, reps: [12, 15], rest: 60 },
        { muscle: 'shoulders', patterns: ['lateral-raise'], type: 'isolation', sets: 3, reps: [12, 20], rest: 60 },
        { muscle: 'triceps', patterns: ['triceps-compound'], type: 'compound', sets: 2, reps: [8, 12], rest: 120 },
        { muscle: 'triceps', patterns: ['overhead-ext'], type: 'isolation', sets: 2, reps: [10, 15], rest: 60 }
      ]
    },
    'ppl-pull-b': {
      name: 'Pull B',
      focus: 'Row · Vertical pull · Arms',
      slots: [
        { muscle: 'back', patterns: ['horiz-row'], type: 'compound', sets: 3, reps: [8, 12], rest: 120 },
        { muscle: 'back', patterns: ['vertical-pull'], type: 'compound', sets: 3, reps: [8, 12], rest: 120 },
        { muscle: 'shoulders', patterns: ['rear-delt'], type: 'isolation', sets: 2, reps: [12, 20], rest: 60 },
        { muscle: 'back', patterns: ['straight-arm'], type: 'isolation', sets: 2, reps: [10, 15], rest: 60 },
        { muscle: 'biceps', patterns: ['curl'], type: 'isolation', sets: 3, reps: [10, 15], rest: 60 },
        { muscle: 'biceps', patterns: ['hammer-curl'], type: 'isolation', sets: 2, reps: [10, 15], rest: 60 },
        { muscle: 'abs', patterns: [], type: 'isolation', sets: 2, reps: [10, 15], rest: 45 }
      ]
    },
    'ppl-legs-b': {
      name: 'Legs B',
      focus: 'Hinge · Split squat · Calves',
      slots: [
        { muscle: 'hamstrings', patterns: ['hinge'], type: 'compound', sets: 3, reps: [8, 12], rest: 150 },
        { muscle: 'quads', patterns: ['lunge', 'squat'], type: 'compound', sets: 3, reps: [8, 12], rest: 120 },
        { muscle: 'glutes', patterns: ['hip-ext'], type: 'compound', sets: 2, reps: [8, 12], rest: 90 },
        { muscle: 'quads', patterns: ['knee-ext'], type: 'isolation', sets: 2, reps: [12, 15], rest: 60 },
        { muscle: 'hamstrings', patterns: ['knee-flex'], type: 'isolation', sets: 3, reps: [10, 15], rest: 60 },
        { muscle: 'calves', patterns: ['calf'], type: 'isolation', sets: 3, reps: [12, 20], rest: 45 },
        { muscle: 'abs', patterns: [], type: 'isolation', sets: 2, reps: [10, 15], rest: 45 }
      ]
    }
  };

  var PRIORITY_SLOTS = {
    chest: { muscle: 'chest', patterns: ['fly', 'incline-push'], type: 'isolation', reps: [12, 15], rest: 60 },
    back: { muscle: 'back', patterns: ['straight-arm', 'horiz-row'], type: 'isolation', reps: [10, 15], rest: 60 },
    shoulders: { muscle: 'shoulders', patterns: ['lateral-raise', 'rear-delt'], type: 'isolation', reps: [12, 20], rest: 60 },
    biceps: { muscle: 'biceps', patterns: ['curl', 'hammer-curl'], type: 'isolation', reps: [10, 15], rest: 60 },
    triceps: { muscle: 'triceps', patterns: ['pushdown', 'overhead-ext'], type: 'isolation', reps: [10, 15], rest: 60 },
    quads: { muscle: 'quads', patterns: ['knee-ext', 'leg-press'], type: 'isolation', reps: [12, 15], rest: 60 },
    hamstrings: { muscle: 'hamstrings', patterns: ['knee-flex'], type: 'isolation', reps: [10, 15], rest: 60 },
    glutes: { muscle: 'glutes', patterns: ['hip-ext'], type: 'isolation', reps: [10, 15], rest: 60 },
    calves: { muscle: 'calves', patterns: ['calf'], type: 'isolation', reps: [12, 20], rest: 45 },
    abs: { muscle: 'abs', patterns: [], type: 'isolation', reps: [10, 15], rest: 45 }
  };

  function recommendSplit(days, level) {
    var exp = level === 'experienced';
    if (days <= 2) {
      return {
        id: 'fb2', name: 'Full Body ×2', keys: ['fb-a', 'fb-b'],
        why: 'Two full-body sessions hit every muscle twice a week. This is the highest-return structure for a two-day schedule and keeps each session focused on the big patterns.'
      };
    }
    if (days === 3) {
      if (exp) {
        return {
          id: 'ppl3', name: 'Push / Pull / Legs', keys: ['ppl-push-a', 'ppl-pull-a', 'ppl-legs-a'],
          why: 'Push, pull and legs group related muscles into focused sessions. Each muscle gets a dedicated day with roughly 72 hours before its next exposure.'
        };
      }
      return {
        id: 'fb3', name: 'Full Body ×3', keys: ['fb-a', 'fb-b', 'fb-c'],
        why: 'Three full-body days keep training frequency high and let you practise each foundational pattern while technique is still developing. More quality reps, less local fatigue.'
      };
    }
    if (days === 4) {
      return {
        id: 'ul4', name: 'Upper / Lower ×2', keys: ['ul-upper-a', 'ul-lower-a', 'ul-upper-b', 'ul-lower-b'],
        why: 'Upper/lower twice is the most efficient four-day structure: every muscle is trained twice a week, each session stays compact, and there is enough recovery between overlaps.'
      };
    }
    if (days === 5) {
      return {
        id: 'ulppl5', name: 'Upper / Lower / Push / Pull / Legs', keys: ['ul-upper-a', 'ul-lower-a', 'ppl-push-a', 'ppl-pull-a', 'ppl-legs-a'],
        why: 'One upper, one lower and a push/pull/legs block spreads weekly volume across five focused sessions. You get a second exposure for every muscle without marathon workouts.'
      };
    }
    return {
      id: 'ppl6', name: 'Push / Pull / Legs ×2', keys: ['ppl-push-a', 'ppl-pull-a', 'ppl-legs-a', 'ppl-push-b', 'ppl-pull-b', 'ppl-legs-b'],
      why: exp
        ? 'PPL twice maximises weekly volume per muscle while keeping 48–72 hours between sessions. It rewards lifters who can recover from high frequency.'
        : 'PPL twice gives every muscle two focused exposures with a manageable per-session load. Volume stays moderate while frequency does the work.'
    };
  }

  function equipmentAllows(profileEquip, ex) {
    if (!ex) return false;
    if (profileEquip === 'gym') return true;
    if (profileEquip === 'dumbbell') return ex.equip === 'dumbbell' || ex.equip === 'bodyweight';
    return ex.equip === 'bodyweight';
  }

  function equipmentLabel(id) {
    var found = null;
    EQUIPMENT.forEach(function (eq) { if (eq.id === id) found = eq; });
    return found ? found.name : 'Full Gym';
  }

  function goalById(id) {
    var found = GOALS[0];
    GOALS.forEach(function (g) { if (g.id === id) found = g; });
    return found;
  }

  function themeById(id) {
    return THEME_MAP[id] || THEMES[0];
  }

  FC.data = {
    MUSCLES: MUSCLES,
    MUSCLE_MAP: MUSCLE_MAP,
    muscleName: muscleName,
    SUB_MUSCLES: SUB_MUSCLES,
    subMusclesFor: subMusclesFor,
    subMuscleById: subMuscleById,
    subMuscleName: subMuscleName,
    subMuscleParent: subMuscleParent,
    EXERCISES: EXERCISES,
    allExercises: allExercises,
    exerciseById: exerciseById,
    customExercises: customExercises,
    setCustomExercises: setCustomExercises,
    EQUIPMENT: EQUIPMENT,
    equipmentAllows: equipmentAllows,
    equipmentLabel: equipmentLabel,
    LEVELS: LEVELS,
    GOALS: GOALS,
    goalById: goalById,
    PRIORITIES: PRIORITIES,
    THEMES: THEMES,
    themeById: themeById,
    BLUEPRINTS: BLUEPRINTS,
    PRIORITY_SLOTS: PRIORITY_SLOTS,
    recommendSplit: recommendSplit
  };
})();
