// Animated stick-figure demos for each move. Each move loops between pose A and pose B.
// Coordinates: viewBox "-20 0 240 200", floor at y=180, figure faces right.
(() => {
  'use strict';

  const P = (h, s, el, wr, hp, kn, ft, bk, bf) => ({ h, s, el, wr, hp, kn, ft, bk, bf });

  const DEMO = {
    'Kettlebell Swing': {
      prop: 'kb', hl: ['core', 'arm', 'leg'],
      A: P([124, 66], [110, 86], [106, 118], [108, 140], [80, 112], [92, 146], [80, 180], [86, 150], [104, 180]),
      B: P([108, 28], [104, 56], [128, 68], [150, 62], [104, 112], [100, 146], [98, 180], [112, 148], [118, 180])
    },
    'Dumbbell Bicep Curl': {
      prop: 'db', hl: ['arm'],
      A: P([100, 30], [100, 56], [96, 94], [94, 124], [100, 112], [100, 146], [100, 180], [108, 146], [114, 180]),
      B: P([100, 30], [100, 56], [96, 94], [112, 66], [100, 112], [100, 146], [100, 180], [108, 146], [114, 180])
    },
    'Overhead Triceps Extension': {
      prop: 'db', hl: ['arm'],
      A: P([100, 34], [100, 60], [118, 44], [98, 22], [100, 112], [100, 146], [100, 180], [108, 146], [114, 180]),
      B: P([100, 34], [100, 60], [118, 44], [124, 6], [100, 112], [100, 146], [100, 180], [108, 146], [114, 180])
    },
    'Mountain Climbers': {
      prop: null, hl: ['core', 'leg'],
      A: P([176, 104], [150, 120], [152, 150], [152, 180], [104, 126], [132, 150], [90, 180], [92, 146], [58, 180]),
      B: P([176, 104], [150, 120], [152, 150], [152, 180], [104, 126], [92, 146], [58, 180], [132, 150], [90, 180])
    },
    'Calf Raises': {
      prop: 'db', hl: ['leg'],
      A: P([100, 30], [100, 56], [94, 90], [92, 120], [100, 112], [100, 146], [100, 180], [108, 146], [114, 180]),
      B: P([100, 22], [100, 48], [94, 82], [92, 112], [100, 104], [100, 138], [100, 172], [108, 138], [114, 172])
    },
    'Goblet Squat': {
      prop: 'kb', hl: ['leg', 'core'],
      A: P([100, 30], [100, 56], [106, 84], [118, 76], [100, 112], [100, 146], [100, 180], [108, 146], [114, 180]),
      B: P([114, 60], [106, 84], [108, 98], [116, 88], [84, 132], [118, 150], [100, 180], [92, 156], [76, 180])
    },
    'One-Arm Kettlebell Row': {
      prop: 'kb', hl: ['arm', 'core'],
      A: P([124, 64], [110, 84], [108, 116], [106, 142], [80, 112], [92, 146], [80, 180], [86, 150], [104, 180]),
      B: P([124, 64], [110, 84], [98, 92], [94, 110], [80, 112], [92, 146], [80, 180], [86, 150], [104, 180])
    },
    'Reverse Lunges': {
      prop: 'db', hl: ['leg'],
      A: P([100, 30], [100, 56], [96, 92], [92, 122], [100, 112], [100, 146], [100, 180], [108, 146], [114, 180]),
      B: P([100, 36], [100, 62], [96, 96], [92, 124], [100, 116], [114, 150], [106, 180], [84, 160], [60, 180])
    },
    'Triceps Kickback': {
      prop: 'db', hl: ['arm'],
      A: P([124, 64], [110, 84], [108, 98], [114, 122], [80, 112], [92, 146], [80, 180], [86, 150], [104, 180]),
      B: P([124, 64], [110, 84], [108, 98], [82, 96], [80, 112], [92, 146], [80, 180], [86, 150], [104, 180])
    },
    'Bicycle Crunches': {
      prop: null, hl: ['core'],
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
    // far leg (dimmed)
    g += ln(p.hp, p.bk, 12, c('leg'), 0.35) + ln(p.bk, p.bf, 11, c('leg'), 0.35);
    // torso, near leg, near arm
    g += ln(p.s, p.hp, 14, c('core'));
    g += ln(p.hp, p.kn, 12, c('leg')) + ln(p.kn, p.ft, 11, c('leg'));
    g += ln(p.s, p.el, 9, c('arm')) + ln(p.el, p.wr, 8, c('arm'));
    g += `<circle cx="${p.h[0]}" cy="${p.h[1]}" r="12" fill="${COL}"/>`;
    // equipment held at the wrist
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
  const PERIOD = 2.8; // seconds per full A→B→A loop

  function frame(ts) {
    const f = reduceMotion.matches ? 0 : (1 - Math.cos((2 * Math.PI * ts / 1000) / PERIOD)) / 2;
    document.querySelectorAll('[data-demo]').forEach(el => {
      if (el.getClientRects().length === 0) return; // hidden: skip work
      const d = DEMO[el.dataset.demo];
      if (!d) return;
      el.innerHTML = draw(mix(d.A, d.B, f), d.prop, d.hl);
    });
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
