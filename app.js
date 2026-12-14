(() => {
  'use strict';

  // ---------- Config ----------
  const KEY = 'ironstreak.v1';
  const WORK = 40;      // seconds on
  const REST = 20;      // seconds off
  const ROUNDS = 2;     // 2 rounds x 5 moves = 10 blocks ≈ 10 min
  const RING_R = 96;
  const RING_C = 2 * Math.PI * RING_R;

  const WORKOUTS = {
    A: {
      name: 'Power & Arms',
      items: [
        { name: 'Kettlebell Swing', load: '8 kg kettlebell', tag: 'Belly · hips', cue: 'Hinge at the hips and snap them forward. Arms just float. Back flat, squeeze glutes.' },
        { name: 'Dumbbell Bicep Curl', load: '2 × 4 kg', tag: 'Biceps', cue: 'Elbows pinned to your sides. Curl up, lower slowly over two seconds.' },
        { name: 'Overhead Triceps Extension', load: '1 × 4 kg, both hands', tag: 'Triceps', cue: 'Dumbbell overhead, elbows close to your ears. Lower behind your head, then press up.' },
        { name: 'Mountain Climbers', load: 'Bodyweight', tag: 'Belly · cardio', cue: 'Plank position, hands under shoulders. Drive knees to chest fast. Keep hips low, belly tight.' },
        { name: 'Calf Raises', load: '2 × 4 kg', tag: 'Calves · feet', cue: 'Rise onto the balls of your feet, pause one second at the top, lower slowly.' }
      ]
    },
    B: {
      name: 'Legs & Core',
      items: [
        { name: 'Goblet Squat', load: '8 kg kettlebell at chest', tag: 'Legs · glutes', cue: 'Sit hips down between your heels. Chest tall, knees track over toes.' },
        { name: 'One-Arm Kettlebell Row', load: '8 kg kettlebell', tag: 'Back · biceps', cue: 'Hinge forward and row the bell to your hip. Switch arms halfway through.' },
        { name: 'Reverse Lunges', load: '2 × 4 kg', tag: 'Legs · balance', cue: 'Step back, lower the back knee toward the floor, push through the front heel. Alternate legs.' },
        { name: 'Triceps Kickback', load: '1 × 4 kg', tag: 'Triceps', cue: 'Hinge forward, elbow pinned high. Straighten the arm fully and squeeze.' },
        { name: 'Bicycle Crunches', load: 'Bodyweight', tag: 'Belly · obliques', cue: 'Elbow to opposite knee, slow and controlled. Lower back stays on the floor.' }
      ]
    }
  };

  const MOTTOS = [
    'Ten minutes. That is all it takes to show up today.',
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
        return { sessions: d.sessions, body: Array.isArray(d.body) ? d.body : [], override: d.override || null };
      }
    } catch (e) { /* corrupt or unavailable: start fresh */ }
    return { sessions: [], body: [], override: null };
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

  function nextKey() {
    if (data.override) return data.override;
    const last = data.sessions[data.sessions.length - 1];
    return last && last.workout === 'A' ? 'B' : 'A';
  }

  // ---------- Rendering ----------
  function renderToday() {
    const s = stats();
    const key = nextKey();
    const w = WORKOUTS[key];
    const other = key === 'A' ? 'B' : 'A';

    $('#topStreak').textContent = `🔥 ${s.cur}`;
    $('#streakNum').textContent = s.cur;
    $('#motto').textContent = MOTTOS[dayOfYear() % MOTTOS.length];

    const today = dayKey();
    $('#week').innerHTML = [6, 5, 4, 3, 2, 1, 0].map(i => {
      const k = addDays(today, -i);
      const cls = ['day', s.days.has(k) ? 'done' : '', i === 0 ? 'today' : ''].join(' ').trim();
      return `<div class="${cls}"><span>${weekdayOf(k)}</span><i></i></div>`;
    }).join('');

    $('#todayStatus').textContent = s.doneToday ? '✓ DONE TODAY · BONUS ROUND?' : "TODAY'S SESSION";
    $('#wName').textContent = `${key} · ${w.name}`;
    $('#wMoves').innerHTML = w.items.map((e, i) =>
      `<li><span class="n">${i + 1}</span><svg class="demo" data-demo="${e.name}" viewBox="-20 0 240 200" aria-hidden="true"></svg><div><b>${e.name}</b><small>${e.load} · ${e.tag}</small>` +
      `<details><summary>How to do it</summary><ol class="steps">${(IronDemo.info(e.name) || { steps: [] }).steps.map(s => `<li>${s}</li>`).join('')}</ol>` +
      `<p class="avoid">Avoid: ${(IronDemo.info(e.name) || { avoid: '' }).avoid}</p></details>` +
      `<a class="yt" href="https://www.youtube.com/results?search_query=${encodeURIComponent(e.name + ' proper form tutorial')}" target="_blank" rel="noopener">▶ Watch a form guide on YouTube</a></div></li>`
    ).join('');
    $('#startBtn').textContent = s.doneToday ? 'GO AGAIN · 10 MIN' : 'START 10-MIN WORKOUT';
    $('#swapBtn').textContent = `Switch to ${other} · ${WORKOUTS[other].name}`;
    $('#swapBtn').dataset.to = other;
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

  function renderBody() {
    const rows = [...data.body].sort((a, b) => a.date.localeCompare(b.date));
    const waist = rows.filter(r => r.waist);
    const svg = $('#chart');

    if (!waist.length) {
      svg.innerHTML = '';
      $('#waistSummary').textContent = 'Log your waist once a week, same spot, same time, to see the trend.';
    } else {
      const vals = waist.map(r => r.waist);
      const min = Math.min(...vals) - 2;
      const max = Math.max(...vals) + 2;
      const span = (max - min) || 1;
      const pts = waist.map((r, i) => {
        const x = waist.length === 1 ? 160 : 14 + i * (292 / (waist.length - 1));
        const y = 146 - ((r.waist - min) / span) * 130;
        return [x, y];
      });
      svg.innerHTML =
        `<polyline class="line" points="${pts.map(p => p.join(',')).join(' ')}"/>` +
        pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="4.5"/>`).join('');
      const first = waist[0].waist;
      const last = waist[waist.length - 1].waist;
      const d = last - first;
      const arrow = d < 0 ? '↓' : d > 0 ? '↑' : '·';
      $('#waistSummary').innerHTML =
        `Now <b>${last} cm</b> · ${arrow} ${Math.abs(d).toFixed(1)} cm since ${waist[0].date}`;
    }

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
  function buildSteps(key) {
    const items = WORKOUTS[key].items;
    const steps = [];
    for (let r = 1; r <= ROUNDS; r++) {
      items.forEach((ex, i) => {
        steps.push({ kind: 'work', ex, i, r, dur: WORK });
        const last = r === ROUNDS && i === items.length - 1;
        if (!last) {
          const nextEx = i + 1 < items.length ? items[i + 1] : items[0];
          steps.push({ kind: 'rest', ex, next: nextEx, i, r, dur: REST });
        }
      });
    }
    return steps;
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

  async function keepAwake() {
    try { if ('wakeLock' in navigator) wake = await navigator.wakeLock.request('screen'); } catch (e) { /* optional */ }
  }
  function releaseAwake() {
    try { if (wake) wake.release(); } catch (e) { /* ignore */ }
    wake = null;
  }

  function startSession() {
    const key = nextKey();
    S = { key, steps: buildSteps(key), idx: 0, started: Date.now(), paused: false, left: 0, endAt: 0, lastBeep: null, timer: null };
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
    S.paused = false;
    $('#pauseBtn').textContent = 'Pause';
    tone(st.kind === 'work' ? 880 : 440, 0.18, 0.25);
    renderStepText(st);
    renderTick(st.dur * 1000);
  }

  function renderStepText(st) {
    // Show the move being done, or the upcoming move during rest.
    $('#sDemo').dataset.demo = (st.kind === 'work' ? st.ex : st.next).name;
    const total = WORKOUTS[S.key].items.length;
    $('#session').classList.toggle('rest', st.kind === 'rest');
    $('#sCounter').textContent = `ROUND ${st.r}/${ROUNDS} · MOVE ${st.i + 1}/${total}`;
    $$('#segs i').forEach((el, i) => {
      el.className = i < S.idx ? 'done' : (i === S.idx ? 'now' : '');
    });
    const nx = S.steps[S.idx + 1];
    if (st.kind === 'work') {
      const info = IronDemo.info(st.ex.name) || { steps: [], avoid: '' };
      $('#sPhase').textContent = 'WORK';
      $('#sName').textContent = st.ex.name;
      $('#sSteps').innerHTML = info.steps.map(s => `<li>${s}</li>`).join('');
      $('#sSteps').hidden = false;
      $('#sAvoid').textContent = info.avoid ? `Avoid: ${info.avoid}` : '';
      $('#sNext').textContent = nx ? (nx.kind === 'work' ? `Up next: ${nx.ex.name}` : 'Rest next') : 'Last move. Finish strong!';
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

  function tick() {
    if (!S || S.paused) return;
    const left = S.endAt - Date.now();
    if (left <= 0) { advance(); return; }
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
    toast('Not counted. Finish a full session to keep your streak.');
  }

  function finish() {
    clearInterval(S.timer);
    const mins = Math.round((Date.now() - S.started) / 6000) / 10;
    data.sessions.push({ id: Date.now(), date: dayKey(), workout: S.key, minutes: Math.max(0.1, mins) });
    data.override = null;
    save();
    tone(988, 0.25, 0.25);
    setTimeout(() => tone(1319, 0.35, 0.25), 220);
    S = null;
    $('#session').hidden = true;
    releaseAwake();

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
  $$('.tabs button').forEach(btn => btn.addEventListener('click', () => {
    $$('.tabs button').forEach(b => b.classList.toggle('active', b === btn));
    $$('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + btn.dataset.view));
    renderAll();
    window.scrollTo(0, 0);
  }));

  $('#startBtn').addEventListener('click', startSession);
  $('#swapBtn').addEventListener('click', () => {
    data.override = $('#swapBtn').dataset.to;
    save();
    renderToday();
  });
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
    const w = parseFloat($('#inWeight').value);
    const wa = parseFloat($('#inWaist').value);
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
    data = { sessions: [], body: [], override: null };
    save();
    renderAll();
    toast('All data erased');
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && S && !wake) keepAwake();
  });

  // ---------- Init ----------
  renderAll();
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => { /* offline cache optional */ });
  }
})();
