(() => {
  'use strict';

  // ---------- Config ----------
  const KEY = 'ironstreak.v1';
  const WORK = 40;      // seconds on
  const REST = 20;      // seconds off
  const READY = 5;      // seconds to get into position before each move
  const RING_R = 96;
  const RING_C = 2 * Math.PI * RING_R;

  // One fixed daily workout: warm-up + 10 moves, 1 round ≈ 12 minutes.
  const DAILY = {
    name: 'Full Body Circuit',
    warmup: { name: 'Jumping Jacks', load: '50 seconds', tag: 'Warm-up', dur: 50 },
    items: [
      { name: 'Kettlebell Swing', load: '8 kg kettlebell', tag: 'Belly · hips · cardio', dur: 40 },
      { name: 'Goblet Squat', load: '8 kg kettlebell at chest', tag: 'Legs · glutes', dur: 40 },
      { name: 'Push-Ups', load: 'Bodyweight', tag: 'Chest · shoulders · triceps', dur: 40 },
      { name: 'Dumbbell Bicep Curl', load: '2 × 4 kg', tag: 'Biceps', dur: 60 },
      { name: 'Dumbbell Hammer Curl', load: '2 × 4 kg', tag: 'Hands · forearms · arms', dur: 60 },
      { name: 'Overhead Triceps Extension', load: '1 × 4 kg, both hands', tag: 'Triceps', dur: 60 },
      { name: 'Kettlebell Sit-Up', load: '8 kg kettlebell overhead', tag: 'Belly · core', dur: 40 },
      { name: 'Bicycle Crunches', load: 'Bodyweight', tag: 'Belly · obliques', dur: 40 },
      { name: 'Superman', load: 'Bodyweight', tag: 'Back · glutes', dur: 40 },
      { name: 'Mountain Climbers', load: 'Bodyweight', tag: 'Belly · cardio', dur: 25 }
    ]
  };

  const MOTTOS = [
    'Twelve minutes. That is all it takes to show up today.',
    'Your future self is watching. Don\'t keep them waiting.',
    'Swing the bell, own the day.',
    'Consistency beats intensity. Every single day.',
    'Small daily wins build a strong body.',
    'Sweat now, shine later.',
    'The streak is not the goal. The person you become is.'
  ];

  const BADGES = [
    { label: '3 days', icon: '🔥', ok: s => s.best >= 3 },
    { label: '7 days', icon: '🔥', ok: s => s.best >= 7 },
    { label: '14 days', icon: '🔥', ok: s => s.best >= 14 },
    { label: '30 days', icon: '🏆', ok: s => s.best >= 30 },
    { label: '1st workout', icon: '💪', ok: s => s.total >= 1 },
    { label: '10 workouts', icon: '💪', ok: s => s.total >= 10 },
    { label: '25 workouts', icon: '⚡', ok: s => s.total >= 25 },
    { label: '50 workouts', icon: '👑', ok: s => s.total >= 50 }
  ];

  // ---------- State & storage ----------
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];

  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY));
      if (d && Array.isArray(d.sessions)) {
        return { sessions: d.sessions, body: Array.isArray(d.body) ? d.body : [] };
      }
    } catch (e) { /* corrupt or unavailable: start fresh */ }
    return { sessions: [], body: [] };
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { toast('Storage is full or blocked'); }
  }

  let data = load();
  let S = null;            // active workout session
  let wake = null;         // screen wake lock
  let AC = null;           // audio context
  let muted = localStorage.getItem('ironstreak.muted') === '1';

  // ---------- Dates ----------
  const pad = n => String(n).padStart(2, '0');
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  function addDays(key, n) {
    const [y, m, d] = key.split('-').map(Number);
    return dayKey(new Date(y, m - 1, d + n));
  }
  function weekdayOf(key) {
    const [y, m, d] = key.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'narrow' });
  }
  function dayOfYear() {
    const now = new Date();
    return Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 86400000);
  }

  // ---------- Stats ----------
  function stats() {
    const days = new Set(data.sessions.map(s => s.date));
    const today = dayKey();
    // Current streak: counts today if done, otherwise yesterday keeps it alive.
    let cur = 0;
    let k = days.has(today) ? today : addDays(today, -1);
    while (days.has(k)) { cur++; k = addDays(k, -1); }
    // Best streak across history.
    let best = 0, run = 0, prev = null;
    for (const d of [...days].sort()) {
      run = (prev && addDays(prev, 1) === d) ? run + 1 : 1;
      if (run > best) best = run;
      prev = d;
    }
    const minutes = data.sessions.reduce((a, s) => a + (s.minutes || 0), 0);
    return { days, cur, best, total: data.sessions.length, minutes, doneToday: days.has(today) };
  }

  // ---------- Rendering ----------
  function renderToday() {
    const s = stats();
    $('#topStreak').textContent = `🔥 ${s.cur}`;
    $('#streakNum').textContent = s.cur;
    $('#motto').textContent = MOTTOS[dayOfYear() % MOTTOS.length];

    const today = dayKey();
    // Week strip: Monday → Sunday of the current week.
    const monday = addDays(today, -((new Date().getDay() + 6) % 7));
    $('#week').innerHTML = [0, 1, 2, 3, 4, 5, 6].map(i => {
      const k = addDays(monday, i);
      const cls = ['day', s.days.has(k) ? 'on' : '', k === today ? 'today' : '', k > today ? 'future' : ''].join(' ').trim();
      return `<div class="${cls}"><span>${weekdayOf(k)}</span><i></i></div>`;
    }).join('');

    $('#todayStatus').textContent = s.doneToday ? '✓ DONE TODAY · BONUS ROUND?' : "TODAY'S SESSION";
    $('#wName').textContent = DAILY.name;
    $('#wMoves').innerHTML = [DAILY.warmup, ...DAILY.items].map((e, i) => {
      const info = IronDemo.info(e.name) || { steps: [], avoid: '' };
      const steps = info.steps.map(x => `<li>${x}</li>`).join('');
      const q = encodeURIComponent(e.name + ' proper form tutorial');
      return `<li><span class="n">${i + 1}</span>` +
        `<svg class="demo" data-demo="${e.name}" viewBox="-20 0 240 200" aria-hidden="true"></svg>` +
        `<div><b>${e.name}</b><small>${e.load} · ${e.tag} · ${e.dur} s</small>` +
        `<details><summary>How to do it</summary><ol class="steps">${steps}</ol>` +
        `<p class="avoid">Avoid: ${info.avoid}</p></details>` +
        `<a class="yt" href="https://www.youtube.com/results?search_query=${q}" target="_blank" rel="noopener">▶ Watch a form guide on YouTube</a>` +
        `</div></li>`;
    }).join('');
    $('#startBtn').textContent = s.doneToday ? 'GO AGAIN · 12 MIN' : 'START 12-MIN WORKOUT';
  }

  function renderProgress() {
    const s = stats();
    $('#sCur').textContent = s.cur;
    $('#sBest').textContent = s.best;
    $('#sTotal').textContent = s.total;
    $('#sMin').textContent = Math.round(s.minutes);

    const today = dayKey();
    let heat = '';
    for (let i = 34; i >= 0; i--) {
      const k = addDays(today, -i);
      heat += `<div class="cell${s.days.has(k) ? ' on' : ''}${k === today ? ' today' : ''}" title="${k}"></div>`;
    }
    $('#heat').innerHTML = heat;

    $('#badges').innerHTML = BADGES.map(b => {
      const ok = b.ok(s);
      return `<div class="badge${ok ? ' unlocked' : ''}"><div class="bi">${ok ? b.icon : '🔒'}</div><span>${b.label}</span></div>`;
    }).join('');
  }

  // Line chart for one body measurement (waist or weight). Works with decimals.
  function drawTrend(svgSel, summarySel, entries, key, unit, emptyText) {
    const svg = $(svgSel);
    if (!entries.length) {
      svg.innerHTML = '';
      $(summarySel).textContent = emptyText;
      return;
    }
    const vals = entries.map(r => r[key]);
    const min = Math.min(...vals) - 1;
    const max = Math.max(...vals) + 1;
    const span = (max - min) || 1;
    const pts = entries.map((r, i) => {
      const x = entries.length === 1 ? 160 : 14 + i * (292 / (entries.length - 1));
      const y = 146 - ((r[key] - min) / span) * 130;
      return [x, y];
    });
    svg.innerHTML =
      `<polyline class="line" points="${pts.map(p => p.join(',')).join(' ')}"/>` +
      pts.map(p => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4.5"/>`).join('');
    const first = entries[0][key];
    const last = entries[entries.length - 1][key];
    const d = Math.round((last - first) * 10) / 10;
    const arrow = d < 0 ? '↓' : d > 0 ? '↑' : '·';
    $(summarySel).innerHTML =
      `Now <b>${last} ${unit}</b> · ${arrow} ${Math.abs(d).toFixed(1)} ${unit} since ${entries[0].date}`;
  }

  function renderBody() {
    const rows = [...data.body].sort((a, b) => a.date.localeCompare(b.date));
    drawTrend('#chart', '#waistSummary', rows.filter(r => r.waist), 'waist', 'cm',
      'Log your waist once a week, same spot, same time, to see the trend.');
    drawTrend('#chartWeight', '#weightSummary', rows.filter(r => r.weight), 'weight', 'kg',
      'Log your weight a few times a week to see the trend.');

    const list = [...rows].reverse();
    $('#bodyList').innerHTML = list.length
      ? list.map(r => {
          const parts = [];
          if (r.weight) parts.push(`${r.weight} kg`);
          if (r.waist) parts.push(`waist ${r.waist} cm`);
          return `<li><div><b>${r.date}</b><small>${parts.join(' · ')}</small></div>` +
                 `<button class="x" data-del="${r.date}" aria-label="Delete entry">✕</button></li>`;
        }).join('')
      : '<li class="empty">No entries yet.</li>';
  }

  function renderAll() { renderToday(); renderProgress(); renderBody(); }

  // ---------- Workout session ----------
  // Warm-up, then each move with a get-ready countdown and a rest between moves.
  function buildSteps() {
    const items = DAILY.items;
    const steps = [
      { kind: 'ready', ex: DAILY.warmup, next: DAILY.warmup, dur: READY },
      { kind: 'warm', ex: DAILY.warmup, i: -1, dur: DAILY.warmup.dur }
    ];
    items.forEach((ex, i) => {
      steps.push({ kind: 'ready', ex, next: ex, dur: READY });
      steps.push({ kind: 'work', ex, i, dur: ex.dur || WORK });
      if (i < items.length - 1) {
        steps.push({ kind: 'rest', ex, next: items[i + 1], i, dur: REST });
      }
    });
    return steps;
  }

  // Bell synthesised in the browser: a fundamental plus inharmonic overtones that decay at
  // different rates, which is what makes it sound like a struck bell instead of a beep.
  function bell(base = 880, vol = 0.35) {
    if (muted) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      if (AC.state === 'suspended') AC.resume();
      const t0 = AC.currentTime;
      const master = AC.createGain();
      master.gain.value = vol;
      master.connect(AC.destination);
      // [frequency ratio, loudness, seconds until silent]
      [[1, 1, 2.4], [2.0, 0.45, 1.8], [2.76, 0.3, 1.3], [5.4, 0.15, 0.8], [6.9, 0.08, 0.5]].forEach(([ratio, amp, decay]) => {
        const o = AC.createOscillator();
        const g = AC.createGain();
        o.type = 'sine';
        o.frequency.value = base * ratio;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(amp, t0 + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
        o.connect(g).connect(master);
        o.start(t0);
        o.stop(t0 + decay + 0.05);
      });
    } catch (e) { /* audio not available */ }
  }

  function tone(freq, dur = 0.18, vol = 0.2) {
    if (muted) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      if (AC.state === 'suspended') AC.resume();
      const o = AC.createOscillator();
      const g = AC.createGain();
      o.type = 'sine';
      o.frequency.value = freq;
      g.gain.setValueAtTime(vol, AC.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + dur);
      o.connect(g).connect(AC.destination);
      o.start();
      o.stop(AC.currentTime + dur + 0.05);
    } catch (e) { /* audio not available */ }
  }

  // Audio session: 'playback' lets workout sounds play when the iPhone's silent switch is on,
  // so they follow the volume buttons instead of the mode switch. 'auto' restores normal behaviour.
  function setAudioSession(type) {
    try { if ('audioSession' in navigator) navigator.audioSession.type = type; } catch (e) { /* not supported */ }
  }

  async function keepAwake() {
    if (!('wakeLock' in navigator)) {
      toast('Your browser cannot keep the screen on. Set Auto-Lock to Never while training.');
      return;
    }
    try {
      wake = await navigator.wakeLock.request('screen');
      // iOS releases the lock when the app is backgrounded or the screen is locked; re-acquire on return.
      wake.addEventListener('release', () => { wake = null; });
    } catch (e) {
      toast('Could not keep the screen on. Set Auto-Lock to Never while training.');
    }
  }
  function releaseAwake() {
    try { if (wake) wake.release(); } catch (e) { /* ignore */ }
    wake = null;
  }

  function startSession() {
    // Bell on for every workout: a saved mute must not silence the start and timeout bells.
    muted = false;
    localStorage.setItem('ironstreak.muted', '0');
    $('#muteBtn').textContent = '🔊';
    setAudioSession('playback');
    S = { steps: buildSteps(), idx: 0, started: Date.now(), paused: false, left: 0, endAt: 0, lastBeep: null, timer: null };
    $('#segs').innerHTML = S.steps.map(() => '<i></i>').join('');
    $('#pauseBtn').textContent = 'Pause';
    $('#session').hidden = false;
    keepAwake();
    beginStep();
    S.timer = setInterval(tick, 200);
  }

  function beginStep() {
    const st = S.steps[S.idx];
    S.endAt = Date.now() + st.dur * 1000;
    S.lastBeep = null;
    S.half = false;
    S.near = false;
    S.paused = false;
    $('#pauseBtn').textContent = 'Pause';
    tone(st.kind === 'rest' ? 440 : 880, 0.18, 0.25);
    renderStepText(st);
    renderTick(st.dur * 1000);
  }

  function renderStepText(st) {
    // Show the move being done, or the upcoming move during rest.
    $('#sDemo').dataset.demo = (st.kind === 'rest' ? st.next : st.ex).name;
    const total = DAILY.items.length;
    $('#session').classList.toggle('rest', st.kind === 'rest');
    $('#session').classList.toggle('warm', st.kind === 'warm');
    $('#session').classList.toggle('ready', st.kind === 'ready');
    const moveNo = st.ex === DAILY.warmup ? null : DAILY.items.indexOf(st.ex) + 1;
    $('#sCounter').textContent =
      st.kind === 'warm' ? `WARM-UP · ${DAILY.warmup.dur} SEC` :
      st.kind === 'ready' ? (moveNo === null ? 'GET READY · WARM-UP' : `GET READY · MOVE ${moveNo}/${total}`) :
      `MOVE ${st.kind === 'work' ? st.i + 1 : st.i + 2}/${total}`;
    $$('#segs i').forEach((el, i) => {
      el.className = i < S.idx ? 'done' : (i === S.idx ? 'now' : '');
    });
    const nx = S.steps[S.idx + 1];
    if (st.kind !== 'rest') {
      const info = IronDemo.info(st.ex.name) || { steps: [], avoid: '' };
      $('#sPhase').textContent = st.kind === 'warm' ? 'WARM-UP' : st.kind === 'ready' ? 'GET READY' : 'WORK';
      $('#sName').textContent = st.ex.name;
      $('#sSteps').innerHTML = info.steps.map(s => `<li>${s}</li>`).join('');
      $('#sSteps').hidden = false;
      $('#sAvoid').textContent = info.avoid ? `Avoid: ${info.avoid}` : '';
      $('#sNext').textContent = st.kind === 'ready'
        ? `Get into position. Starting in ${READY} seconds.`
        : nx ? `Up next: ${nx.kind === 'rest' ? 'rest' : nx.ex.name}` : 'Last move. Finish strong!';
    } else {
      $('#sPhase').textContent = 'REST';
      $('#sName').textContent = 'Breathe. Shake it out.';
      $('#sSteps').innerHTML = '';
      $('#sSteps').hidden = true;
      const nInfo = IronDemo.info(st.next.name) || { steps: [], avoid: '' };
      $('#sAvoid').textContent = nInfo.steps[0] ? `Get ready: ${nInfo.steps[0]}` : '';
      $('#sNext').textContent = `Up next: ${st.next.name}`;
    }
  }

  function renderTick(leftMs) {
    const st = S.steps[S.idx];
    const frac = Math.max(0, Math.min(1, leftMs / (st.dur * 1000)));
    const ring = $('#ring');
    ring.style.strokeDasharray = RING_C;
    ring.style.strokeDashoffset = RING_C * (1 - frac);
    $('#sSecs').textContent = Math.max(0, Math.ceil(leftMs / 1000));
  }

  // Encouragement: spoken lines and a short upbeat chime during each move (muted with the sound toggle).
  const CHEERS = [
    'Keep going, you got this!',
    'Strong! Every rep counts.',
    'Breathe and push!',
    'Great work, stay tight!',
    'Look at you go!',
    'Power through!'
  ];
  function say(text) {
    if (muted || !('speechSynthesis' in window)) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US';
      u.rate = 1.05;
      u.volume = 1;
      speechSynthesis.speak(u);
    } catch (e) { /* speech not available */ }
  }
  function cheer() {
    tone(660, 0.1, 0.18);
    setTimeout(() => tone(880, 0.1, 0.18), 110);
    setTimeout(() => tone(1100, 0.16, 0.18), 220);
    setTimeout(() => say(CHEERS[Math.floor(Math.random() * CHEERS.length)]), 350);
  }

  function tick() {
    if (!S || S.paused) return;
    const left = S.endAt - Date.now();
    if (left <= 0) {
      // The exercise timer ran out: ring the bell. Rest and get-ready end silently.
      const done = S.steps[S.idx];
      if (done.kind === 'work' || done.kind === 'warm') bell(740, 0.4);
      advance();
      return;
    }
    // Halfway through an exercise: cheer. Last 10 seconds: "Almost there!"
    if (S.steps[S.idx].kind === 'work' || S.steps[S.idx].kind === 'warm') {
      const total = S.steps[S.idx].dur * 1000;
      if (!S.half && left <= total / 2) { S.half = true; cheer(); }
      if (!S.near && left <= 10000) { S.near = true; say('Almost there!'); }
    }
    const sec = Math.ceil(left / 1000);
    if (sec <= 3 && sec !== S.lastBeep) { S.lastBeep = sec; tone(660, 0.12, 0.2); }
    renderTick(left);
  }

  function advance() {
    S.idx++;
    if (S.idx >= S.steps.length) { finish(); return; }
    beginStep();
  }

  function togglePause() {
    if (!S) return;
    if (S.paused) {
      S.endAt = Date.now() + S.left;
      S.paused = false;
      $('#pauseBtn').textContent = 'Pause';
    } else {
      S.left = S.endAt - Date.now();
      S.paused = true;
      $('#pauseBtn').textContent = 'Resume';
    }
  }

  function stopSession() {
    if (!S) return;
    clearInterval(S.timer);
    S = null;
    $('#session').hidden = true;
    releaseAwake();
    setAudioSession('auto');
    toast('Not counted. Finish the full session to keep your streak.');
  }

  function finish() {
    clearInterval(S.timer);
    const mins = Math.round((Date.now() - S.started) / 6000) / 10;
    data.sessions.push({ id: Date.now(), date: dayKey(), workout: 'DAILY', minutes: Math.max(0.1, mins) });
    save();
    bell(988, 0.4);
    setTimeout(() => bell(1319, 0.4), 350);
    setTimeout(() => bell(1568, 0.4), 700);
    S = null;
    $('#session').hidden = true;
    releaseAwake();
    setAudioSession('auto');

    const s = stats();
    $('#doneStreak').textContent = s.cur;
    $('#doneMsg').textContent =
      s.cur >= 7 ? `${s.cur} days straight. This is becoming who you are.` :
      s.cur > 1 ? `${s.cur} days in a row. Keep the chain alive tomorrow.` :
      'Day one is done. The hardest part is over.';
    $('#done').hidden = false;
    renderAll();
  }

  // ---------- Toast ----------
  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
  }

  // ---------- Events ----------
  // Short tick on every button press, so taps feel responsive (muted with the sound toggle).
  document.addEventListener('click', e => {
    if (e.target.closest('button')) tone(1600, 0.03, 0.05);
  }, true);

  $$('.tabs button').forEach(btn => btn.addEventListener('click', () => {
    $$('.tabs button').forEach(b => b.classList.toggle('active', b === btn));
    $$('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + btn.dataset.view));
    renderAll();
    window.scrollTo(0, 0);
  }));

  $('#startBtn').addEventListener('click', startSession);
  $('#pauseBtn').addEventListener('click', togglePause);
  $('#skipBtn').addEventListener('click', () => { if (S) advance(); });
  $('#stopBtn').addEventListener('click', stopSession);
  $('#muteBtn').addEventListener('click', () => {
    muted = !muted;
    localStorage.setItem('ironstreak.muted', muted ? '1' : '0');
    $('#muteBtn').textContent = muted ? '🔇' : '🔊';
  });
  $('#muteBtn').textContent = muted ? '🔇' : '🔊';
  $('#doneClose').addEventListener('click', () => { $('#done').hidden = true; renderAll(); });

  $('#bodyForm').addEventListener('submit', e => {
    e.preventDefault();
    // Accept decimals with a dot or a comma, e.g. 67.3 or 67,3.
    const num = v => { const n = parseFloat(String(v).trim().replace(',', '.')); return Number.isFinite(n) && n > 0 ? Math.round(n * 10) / 10 : NaN; };
    const w = num($('#inWeight').value);
    const wa = num($('#inWaist').value);
    if (!w && !wa) { toast('Enter a weight or a waist measurement'); return; }
    const date = dayKey();
    let row = data.body.find(r => r.date === date);
    if (!row) { row = { date }; data.body.push(row); }
    if (w) row.weight = w;
    if (wa) row.waist = wa;
    save();
    $('#inWeight').value = '';
    $('#inWaist').value = '';
    renderBody();
    toast('Saved. Keep going 💪');
  });

  $('#bodyList').addEventListener('click', e => {
    const btn = e.target.closest('[data-del]');
    if (!btn) return;
    const date = btn.dataset.del;
    data.body = data.body.filter(r => r.date !== date);
    save();
    renderBody();
  });

  $('#exportBtn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ironstreak-${dayKey()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  });

  $('#importBtn').addEventListener('click', () => $('#importFile').click());
  $('#importFile').addEventListener('change', async e => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      if (!Array.isArray(d.sessions)) throw new Error('bad');
      const ids = new Set(data.sessions.map(s => s.id));
      d.sessions.forEach(s => { if (!ids.has(s.id)) data.sessions.push(s); });
      const dates = new Set(data.body.map(r => r.date));
      (d.body || []).forEach(r => { if (!dates.has(r.date)) data.body.push(r); });
      data.sessions.sort((a, b) => a.id - b.id);
      save();
      renderAll();
      toast('Backup merged ✓');
    } catch (err) {
      toast('That file is not an IronStreak backup');
    }
    e.target.value = '';
  });

  $('#eraseBtn').addEventListener('click', () => {
    if (!confirm('Erase all workouts and body data on this device?')) return;
    data = { sessions: [], body: [] };
    save();
    renderAll();
    toast('All data erased');
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && S && !wake) keepAwake();
  });

  // ---------- Pull to refresh ----------
  // Home-screen (standalone) iPhone apps have no built-in pull-to-refresh, so pulling down
  // from the top reloads the app. Data lives in local storage, so nothing is lost.
  (() => {
    const ptr = $('#ptr');
    const LIMIT = 80;
    let startY = null, pull = 0, refreshing = false;

    const show = d => {
      const shown = Math.min(d, LIMIT + 20);
      ptr.style.opacity = String(Math.min(1, d / LIMIT));
      ptr.style.transform = `translate(-50%, ${shown - 70}px)`;
      ptr.classList.toggle('ready', d >= LIMIT);
      ptr.textContent = d >= LIMIT ? 'Release to refresh' : 'Pull to refresh';
    };
    const hide = () => {
      ptr.style.opacity = '0';
      ptr.style.transform = 'translate(-50%, -70px)';
      ptr.classList.remove('ready');
    };

    window.addEventListener('touchstart', e => {
      startY = (window.scrollY <= 0 && !S && !refreshing) ? e.touches[0].clientY : null;
      pull = 0;
    }, { passive: true });

    window.addEventListener('touchmove', e => {
      if (startY === null) return;
      pull = Math.max(0, e.touches[0].clientY - startY);
      if (pull > 0) show(pull);
    }, { passive: true });

    window.addEventListener('touchend', () => {
      if (startY === null) return;
      const go = pull >= LIMIT;
      startY = null;
      if (go) {
        refreshing = true;
        ptr.textContent = 'Refreshing…';
        ptr.classList.add('ready');
        setTimeout(() => location.reload(), 200);
      } else {
        hide();
      }
    }, { passive: true });
  })();

  // ---------- Init ----------
  renderAll();
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => { /* offline cache optional */ });
  }
})();
