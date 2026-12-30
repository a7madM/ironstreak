// Exercise demos: animated stick figures plus written steps and common mistakes.
// Each figure holds pose A, moves, holds pose B, then returns, so every position is readable.
// Coordinates: viewBox "-20 0 240 200", floor at y=180, figure faces right.
(() => {
  'use strict';

  const P = (h, s, el, wr, hp, kn, ft, bk, bf) => ({ h, s, el, wr, hp, kn, ft, bk, bf });

  const DEMO = {
    'Jumping Jacks': {
      prop: null, hl: ['leg', 'arm'],
      steps: [
        'Stand tall with your feet together and arms at your sides.',
        'Jump your feet wide while raising your arms overhead.',
        'Jump back to start and repeat at a steady rhythm. Jog on the spot if you prefer.'
      ],
      avoid: 'Landing hard on your knees. Go slower if your joints hurt.',
      A: P([100, 30], [100, 56], [94, 88], [92, 116], [100, 112], [100, 146], [100, 180], [108, 146], [114, 180]),
      B: P([100, 30], [100, 56], [76, 36], [68, 14], [100, 112], [80, 146], [66, 180], [120, 146], [134, 180])
    },
    'Dumbbell Hammer Curl': {
      prop: 'db', hl: ['arm'],
      steps: [
        'Stand tall, a dumbbell in each hand. Palms face your body (hammer grip).',
        'Curl up toward your shoulder. Keep your wrist straight, elbow pinned.',
        'Lower slowly over 2 seconds until your arm is straight.'
      ],
      avoid: 'Swinging your body, or bending your wrist as you curl.',
      A: P([100, 30], [100, 56], [96, 94], [94, 124], [100, 112], [100, 146], [100, 180], [108, 146], [114, 180]),
      B: P([100, 30], [100, 56], [96, 94], [110, 68], [100, 112], [100, 146], [100, 180], [108, 146], [114, 180])
    },
    'Kettlebell Sit-Up': {
      prop: 'kb', hl: ['core'],
      steps: [
        'Lie on your back, knees bent. Hold the kettlebell straight up with both hands.',
        'Curl your upper body up and reach the bell toward your knees.',
        'Lower slowly back down with control. Keep the bell over your chest.'
      ],
      avoid: 'Pulling on your neck, or swinging the bell to get up.',
      A: P([46, 164], [64, 170], [70, 130], [74, 92], [108, 172], [124, 140], [150, 178], [146, 174], [184, 176]),
      B: P([98, 116], [88, 146], [112, 136], [134, 120], [108, 172], [124, 140], [150, 178], [146, 174], [184, 176])
    },
    'Kettlebell Swing': {
      prop: 'kb', hl: ['core', 'arm', 'leg'],
      steps: [
        'Feet wider than shoulders. Bell on the floor just in front of you.',
        'Hinge at the hips: push them back, bell swings back between your legs.',
        'Snap hips forward hard. Bell floats up to chest height. Arms stay loose.'
      ],
      avoid: 'Squatting it down, lifting with your arms, or rounding your lower back.',
      A: P([124, 66], [110, 86], [106, 118], [108, 140], [80, 112], [92, 146], [80, 180], [86, 150], [104, 180]),
      B: P([108, 28], [104, 56], [128, 68], [150, 62], [104, 112], [100, 146], [98, 180], [112, 148], [118, 180])
    },
    'Dumbbell Bicep Curl': {
      prop: 'db', hl: ['arm'],
      steps: [
        'Stand tall, a dumbbell in each hand, palms facing forward.',
        'Curl up toward your shoulders. Elbows stay pinned to your sides.',
        'Lower slowly over 2 seconds until your arms are straight.'
      ],
      avoid: 'Swinging your body to lift the weight, or elbows drifting forward.',
      A: P([100, 30], [100, 56], [96, 94], [94, 124], [100, 112], [100, 146], [100, 180], [108, 146], [114, 180]),
      B: P([100, 30], [100, 56], [96, 94], [112, 66], [100, 112], [100, 146], [100, 180], [108, 146], [114, 180])
    },
    'Overhead Triceps Extension': {
      prop: 'db', hl: ['arm'],
      steps: [
        'Hold one dumbbell with both hands overhead. Elbows point up.',
        'Lower it behind your head. Elbows stay close to your ears.',
        'Press straight up until your arms are fully extended.'
      ],
      avoid: 'Elbows flaring wide, or arching your lower back to press.',
      A: P([100, 34], [100, 60], [118, 44], [98, 22], [100, 112], [100, 146], [100, 180], [108, 146], [114, 180]),
      B: P([100, 34], [100, 60], [118, 44], [124, 6], [100, 112], [100, 146], [100, 180], [108, 146], [114, 180])
    },
    'Push-Ups': {
      prop: null, hl: ['arm', 'core'],
      steps: [
        'Hands on the floor slightly wider than shoulders, body in one straight line.',
        'Lower your chest toward the floor, elbows angled back about 45 degrees.',
        'Push back up until your arms are straight. Too hard? Put your knees down.'
      ],
      avoid: 'Hips sagging, or elbows flaring straight out to the sides.',
      A: P([174, 106], [150, 120], [152, 150], [152, 180], [100, 145], [70, 161], [39, 176], [72, 163], [43, 176]),
      B: P([185, 146], [162, 158], [132, 158], [152, 180], [106, 166], [73, 171], [39, 176], [75, 173], [43, 176])
    },
    'Superman': {
      prop: null, hl: ['core', 'leg'],
      steps: [
        'Lie face down, arms stretched out in front, legs straight.',
        'Lift your arms, chest and legs off the floor together. Squeeze your back and glutes.',
        'Hold 2 seconds, then lower slowly.'
      ],
      avoid: 'Cranking your neck up, or jerking to get higher. Look at the floor.',
      A: P([150, 164], [128, 170], [156, 174], [186, 175], [88, 172], [58, 174], [24, 176], [60, 172], [28, 174]),
      B: P([148, 138], [128, 150], [156, 142], [184, 132], [88, 172], [58, 162], [26, 148], [60, 160], [30, 146])
    },
    'Mountain Climbers': {
      prop: null, hl: ['core', 'leg'],
      steps: [
        'Plank: hands under shoulders, body in one straight line.',
        'Drive one knee toward your chest, then switch legs quickly.',
        'Keep hips level and belly tight. Breathe steadily.'
      ],
      avoid: 'Hips piking up in the air, or your lower back sagging.',
      A: P([176, 104], [150, 120], [152, 150], [152, 180], [104, 126], [132, 150], [90, 180], [92, 146], [58, 180]),
      B: P([176, 104], [150, 120], [152, 150], [152, 180], [104, 126], [92, 146], [58, 180], [132, 150], [90, 180])
    },
    'Calf Raises': {
      prop: 'db', hl: ['leg'],
      steps: [
        'Stand tall, dumbbells at your sides, feet hip-width apart.',
        'Rise up onto the balls of your feet as high as you can.',
        'Pause 1 second, then lower slowly to a full stretch.'
      ],
      avoid: 'Bouncing. Holding a wall or rail for balance is fine.',
      A: P([100, 30], [100, 56], [94, 90], [92, 120], [100, 112], [100, 146], [100, 180], [108, 146], [114, 180]),
      B: P([100, 22], [100, 48], [94, 82], [92, 112], [100, 104], [100, 138], [100, 172], [108, 138], [114, 172])
    },
    'Goblet Squat': {
      prop: 'kb', hl: ['leg', 'core'],
      steps: [
        'Hold the kettlebell by the horns, close to your chest.',
        'Sit your hips down and back. Knees track over your toes, chest up.',
        'Push the floor away to stand. Squeeze your glutes at the top.'
      ],
      avoid: 'Knees caving inward, or heels lifting off the floor.',
      A: P([100, 30], [100, 56], [106, 84], [118, 76], [100, 112], [100, 146], [100, 180], [108, 146], [114, 180]),
      B: P([114, 60], [106, 84], [108, 98], [116, 88], [84, 132], [118, 150], [100, 180], [92, 156], [76, 180])
    },
    'One-Arm Kettlebell Row': {
      prop: 'kb', hl: ['arm', 'core'],
      steps: [
        'Hinge forward with a flat back. Free hand on your thigh.',
        'Pull the bell up to your hip, elbow close to your body.',
        'Lower with control. Switch arms halfway through.'
      ],
      avoid: 'Twisting your torso, or rounding your back to pull.',
      A: P([124, 64], [110, 84], [108, 116], [106, 142], [80, 112], [92, 146], [80, 180], [86, 150], [104, 180]),
      B: P([124, 64], [110, 84], [98, 92], [94, 110], [80, 112], [92, 146], [80, 180], [86, 150], [104, 180])
    },
    'Reverse Lunges': {
      prop: 'db', hl: ['leg'],
      steps: [
        'Stand tall, dumbbells at your sides.',
        'Step one foot back and lower the back knee toward the floor.',
        'Push through the front heel to stand. Then switch legs.'
      ],
      avoid: 'Front knee caving inward, or leaning far forward.',
      A: P([100, 30], [100, 56], [96, 92], [92, 122], [100, 112], [100, 146], [100, 180], [108, 146], [114, 180]),
      B: P([100, 36], [100, 62], [96, 96], [92, 124], [100, 116], [114, 150], [106, 180], [84, 160], [60, 180])
    },
    'Triceps Kickback': {
      prop: 'db', hl: ['arm'],
      steps: [
        'Hinge forward with a flat back. Upper arm tucked by your side, elbow bent.',
        'Straighten your arm straight back until the elbow locks.',
        'Pause and squeeze the triceps, then bend the elbow back slowly.'
      ],
      avoid: 'Swinging the elbow up, or moving your shoulder instead of your forearm.',
      A: P([124, 64], [110, 84], [108, 98], [114, 122], [80, 112], [92, 146], [80, 180], [86, 150], [104, 180]),
      B: P([124, 64], [110, 84], [108, 98], [82, 96], [80, 112], [92, 146], [80, 180], [86, 150], [104, 180])
    },
    'Bicycle Crunches': {
      prop: null, hl: ['core'],
      steps: [
        'Lie on your back. Hands lightly behind your head, not pulling your neck.',
        'Bring one elbow toward the opposite knee. Lift your shoulders off the floor.',
        'Alternate sides slowly. Keep your lower back on the floor.'
      ],
      avoid: 'Yanking your neck forward, or going so fast that form breaks.',
      A: P([68, 146], [84, 166], [88, 140], [70, 150], [108, 172], [140, 136], [154, 178], [150, 176], [186, 176]),
      B: P([44, 166], [62, 172], [70, 152], [50, 160], [108, 172], [152, 176], [188, 178], [134, 134], [160, 178])
    }
  };

  const COL = '#F2F5F8', HOT = '#C6FF3D', OR = '#FF7A1A', MUTE = '#8A96A6', FLOOR = '#2A3A50';
  const KEYS = ['h', 's', 'el', 'wr', 'hp', 'kn', 'ft', 'bk', 'bf'];

  function mix(A, B, f) {
    const o = {};
    for (const k of KEYS) {
      o[k] = [A[k][0] + (B[k][0] - A[k][0]) * f, A[k][1] + (B[k][1] - A[k][1]) * f];
    }
    return o;
  }

  const ln = (a, b, w, color, op = 1) =>
    `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" ` +
    `stroke="${color}" stroke-width="${w}" stroke-linecap="round" opacity="${op}"/>`;

  function draw(p, prop, hl) {
    const c = k => (hl.includes(k) ? HOT : COL);
    let g = `<line x1="-20" y1="180" x2="220" y2="180" stroke="${FLOOR}" stroke-width="3"/>`;
    // far side (dimmed) so near and far limbs are distinguishable
    g += ln(p.hp, p.bk, 12, c('leg'), 0.3) + ln(p.bk, p.bf, 11, c('leg'), 0.3);
    // torso, near leg, near arm
    g += ln(p.s, p.hp, 14, c('core'));
    g += ln(p.hp, p.kn, 12, c('leg')) + ln(p.kn, p.ft, 11, c('leg'));
    g += ln(p.s, p.el, 9, c('arm')) + ln(p.el, p.wr, 8, c('arm'));
    g += `<circle cx="${p.h[0]}" cy="${p.h[1]}" r="12" fill="${COL}"/>`;
    // equipment at the wrist
    const [x, y] = p.wr;
    if (prop === 'kb') {
      g += `<path d="M${x - 7} ${y - 8} Q${x} ${y - 24} ${x + 7} ${y - 8}" stroke="${OR}" stroke-width="3" fill="none"/>`;
      g += `<circle cx="${x}" cy="${y}" r="10" fill="${OR}"/>`;
    } else if (prop === 'db') {
      g += `<rect x="${x - 12}" y="${y - 4}" width="24" height="8" rx="3" fill="${MUTE}"/>`;
      g += `<rect x="${x - 15}" y="${y - 7}" width="5" height="14" rx="2" fill="${MUTE}"/>`;
      g += `<rect x="${x + 10}" y="${y - 7}" width="5" height="14" rx="2" fill="${MUTE}"/>`;
    }
    return g;
  }

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const PERIOD = 3.6; // seconds for one full cycle: hold A, move, hold B, move back

  // 0 → 1 → 0 over the period, with a pause at each end so each position is readable.
  function progress(seconds) {
    const phase = (seconds % PERIOD) / PERIOD;
    const tri = phase < 0.5 ? phase * 2 : (1 - phase) * 2;      // 0→1→0
    const x = Math.min(1, Math.max(0, (tri - 0.2) / 0.6));      // hold 20% at each end
    return x * x * (3 - 2 * x);                                 // smoothstep
  }

  function frame(ts) {
    const f = reduceMotion.matches ? 0 : progress(ts / 1000);
    document.querySelectorAll('[data-demo]').forEach(el => {
      if (el.getClientRects().length === 0) return; // hidden: skip work
      const d = DEMO[el.dataset.demo];
      if (!d) return;
      el.innerHTML = draw(mix(d.A, d.B, f), d.prop, d.hl);
    });
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  window.IronDemo = { info: name => DEMO[name] || null };
})();
