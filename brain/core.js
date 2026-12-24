/* Sixfold core: exercise registry, saved progress, adaptive engine, helpers.
   Exercises call Brain.register({...}); see README.md for the contract. */
(() => {
  'use strict';
  const params = new URLSearchParams(location.search);
  const testing = params.has('test');            // ?test speeds up waits and exposes answers for test/play.js
  const scale = testing ? 0.05 : 1;

  const SKILLS = [
    { id: 'attention', name: 'Attention', about: 'Staying on what matters and ignoring the rest.' },
    { id: 'speed', name: 'Brain speed', about: 'Taking in sights and sounds accurately when they go by fast.' },
    { id: 'memory', name: 'Memory', about: 'Holding on to what you saw and heard, in order.' },
    { id: 'people', name: 'People skills', about: 'Remembering faces and reading expressions.' },
    { id: 'intelligence', name: 'Intelligence', about: 'Spotting rules, and changing course when they change.' },
    { id: 'navigation', name: 'Navigation', about: 'Keeping your bearings and turning things in your mind.' },
  ];
  const MAX = 20;
  const LENGTH = { short: 0.6, standard: 1, long: 1.5 };
  const list = [];
  const byId = id => list.find(e => e.id === id);
  const register = ex => {
    for (const k of ['id', 'name', 'skill', 'blurb', 'how', 'icon', 'measure', 'trial'])
      if (!ex[k]) throw new Error(`Exercise ${ex.id || '?'} is missing ${k}`);
    if (!SKILLS.some(s => s.id === ex.skill)) throw new Error(`Unknown skill ${ex.skill}`);
    list.push({ trials: 20, keys: '', ...ex });
  };

  /* ---------- small helpers ---------- */
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const lerp = (level, from, to) => from + (to - from) * (clamp(level, 1, MAX) - 1) / (MAX - 1);          // straight line, level 1 to 20
  const geo = (level, from, to) => from * Math.pow(to / from, (clamp(level, 1, MAX) - 1) / (MAX - 1));     // equal ratios; use for milliseconds
  const rand = (a, b) => a + Math.random() * (b - a);
  const int = (a, b) => Math.floor(rand(a, b + 1));                                                       // both ends included
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = int(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const sample = (a, n) => shuffle(a).slice(0, n);
  const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
  const median = a => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const dayKey = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const addDays = (key, n) => { const [y, m, d] = key.split('-').map(Number); return dayKey(new Date(y, m - 1, d + n, 12).getTime()); };

  /* ---------- saved progress ----------
     Always in this browser. On claude.ai, also in the viewer's private area of the page's database. */
  const KEY = 'sixfold.v1';
  const DEFAULTS = { length: 'standard', sound: true, goal: 4, resetAt: 0 };
  const listeners = new Set();
  let data = { owner: null, settings: { ...DEFAULTS }, sessions: [] };
  let remote = null, where = 'browser';
  const num = v => typeof v === 'number' && isFinite(v);
  const cleanSession = s => {
    if (!s || typeof s.id !== 'string' || !/^[\w-]{1,60}$/.test(s.id) || typeof s.ex !== 'string' || !num(s.at) || !num(s.level) || !num(s.acc)) return null;
    return { id: s.id, ex: s.ex, at: s.at, day: /^\d{4}-\d\d-\d\d$/.test(s.day) ? s.day : dayKey(s.at), level: clamp(s.level, 1, MAX),
      best: num(s.best) ? clamp(s.best, 1, MAX) : clamp(s.level, 1, MAX), acc: clamp(s.acc, 0, 1), trials: num(s.trials) ? s.trials : 0, ms: num(s.ms) ? s.ms : 0 };
  };
  const cleanSettings = s => {
    const o = { ...DEFAULTS };
    if (s && LENGTH[s.length]) o.length = s.length;
    if (s && typeof s.sound === 'boolean') o.sound = s.sound;
    if (s && num(s.goal)) o.goal = clamp(Math.round(s.goal), 1, 7);
    if (s && num(s.resetAt)) o.resetAt = s.resetAt;
    return o;
  };
  const tidy = () => {
    const seen = new Map();
    for (const raw of data.sessions) { const s = cleanSession(raw); if (s && s.at > data.settings.resetAt) seen.set(s.id, s); }
    data.sessions = [...seen.values()].sort((a, b) => a.at - b.at);
  };
  const saveLocal = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch { return false; } };
  const changed = () => { tidy(); const ok = saveLocal(); listeners.forEach(f => f()); return ok; };
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (raw) data = { owner: raw.owner || null, settings: cleanSettings(raw.settings), sessions: Array.isArray(raw.sessions) ? raw.sessions : [] };
    tidy();
  } catch { /* storage blocked or damaged: start empty */ }

  let queue = Promise.resolve();
  const push = (id, value) => { if (remote) queue = queue.then(() => remote.doc(id).set(value)).catch(() => { where = 'browser'; listeners.forEach(f => f()); }); };
  const connect = async () => {
    if (!window.claude || !window.claude.use) return;
    try {
      const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
      const id = db && user && await user.id();
      if (!id) return;
      const col = db.collection('data/users/' + id);
      const snap = await col.get();
      if (snap.metadata && snap.metadata.fromCache) return;       // not a real answer; stay local
      if (data.owner && data.owner !== id) data = { owner: id, settings: { ...DEFAULTS }, sessions: [] };
      data.owner = id;
      const have = new Set(); let saved = null;
      snap.docs.forEach(d => { if (d.id === 'prefs') saved = cleanSettings(d.data()); else { have.add(d.id); data.sessions.push(d.data()); } });
      if (saved) data.settings = { ...saved, resetAt: Math.max(saved.resetAt, data.settings.resetAt) };
      tidy();
      remote = { doc: k => db.doc('data/users/' + id + '/' + k) };
      where = 'account';
      data.sessions.filter(s => !have.has(s.id)).forEach(s => push(s.id, s));
      const keep = new Set(data.sessions.map(s => s.id));
      have.forEach(k => { if (!keep.has(k)) queue = queue.then(() => remote.doc(k).delete()).catch(() => {}); });
      changed();
    } catch { /* stay local */ }
  };

  const store = {
    get settings() { return data.settings; },
    get sessions() { return data.sessions; },
    get where() { return where; },
    onChange: f => listeners.add(f),
    set(patch) { data.settings = cleanSettings({ ...data.settings, ...patch }); changed(); push('prefs', data.settings); },
    add(s) { data.sessions.push(s); const ok = changed(); push(s.id, s); return ok || !!remote; },
    reset() {
      const ids = data.sessions.map(s => s.id);
      data.sessions = []; data.settings = { ...data.settings, resetAt: Date.now() };
      changed(); push('prefs', data.settings);
      if (remote) ids.forEach(k => { queue = queue.then(() => remote.doc(k).delete()).catch(() => {}); });
    },
    export: () => JSON.stringify({ app: 'sixfold', version: 1, sessions: data.sessions }),
    import(text) {
      let o; try { o = JSON.parse(text); } catch { return { error: 'That is not a Sixfold backup. Paste the whole text you copied.' }; }
      if (!o || o.app !== 'sixfold' || !Array.isArray(o.sessions)) return { error: 'That is not a Sixfold backup. Paste the whole text you copied.' };
      const have = new Set(data.sessions.map(s => s.id));
      const fresh = o.sessions.map(cleanSession).filter(s => s && !have.has(s.id));
      if (!fresh.length) return { added: 0 };
      // An import after a reset must bring old sessions back.
      const oldest = Math.min(...fresh.map(s => s.at));
      if (oldest <= data.settings.resetAt) data.settings.resetAt = oldest - 1;
      data.sessions.push(...fresh); changed(); push('prefs', data.settings); fresh.forEach(s => push(s.id, s));
      return { added: fresh.length };
    },
  };

  /* ---------- figures drawn from sessions ---------- */
  const stats = {
    of: id => data.sessions.filter(s => s.ex === id),
    level(id) { const a = stats.of(id).slice(-3); return a.length ? mean(a.map(s => s.level)) : null; },
    skill(id) { const a = list.filter(e => e.skill === id).map(e => stats.level(e.id)).filter(v => v !== null); return a.length ? mean(a) : null; },
    days: () => new Set(data.sessions.map(s => s.day)),
    streak() { const d = stats.days(); let k = dayKey(), n = 0; if (!d.has(k)) k = addDays(k, -1); while (d.has(k)) { n++; k = addDays(k, -1); } return n; },
    week() { const t = dayKey(), wd = (new Date().getDay() + 6) % 7, d = stats.days(); return Array.from({ length: 7 }, (_, i) => { const key = addDays(t, i - wd); return { key, done: d.has(key), today: key === t, future: key > t }; }); },
    startLevel(id) { const a = stats.of(id); return a.length ? clamp(Math.floor(a[a.length - 1].level) - 1, 1, MAX) : 1; },
    /* Four exercises from the four skills trained longest ago. Uses only days before today, so the list holds still all day. */
    workout() {
      const today = dayKey(), past = data.sessions.filter(s => s.day < today);
      const last = f => past.reduce((m, s) => f(s) && s.at > m ? s.at : m, 0), count = id => past.filter(s => s.ex === id).length;
      const turn = Math.floor(Date.parse(today + 'T12:00:00Z') / 864e5);
      const done = new Set(data.sessions.filter(s => s.day === today).map(s => s.ex));
      return SKILLS.map((s, i) => ({ s, t: last(x => byId(x.ex)?.skill === s.id), o: (i + turn) % SKILLS.length }))
        .sort((a, b) => a.t - b.t || a.o - b.o).slice(0, 4)
        .map(({ s }) => list.filter(e => e.skill === s.id).sort((a, b) => count(a.id) - count(b.id) || last(x => x.ex === a.id) - last(x => x.ex === b.id))[0])
        .filter(Boolean).map(ex => ({ ex, done: done.has(ex.id) }));
    },
  };

  /* ---------- sound ---------- */
  let ac = null;
  const audio = {
    unlock() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); } catch { ac = null; } },
    get ready() { return !!ac && ac.state === 'running'; },
    /* A tone gliding from f0 to f1 Hz over ms, starting `delay` ms from now. */
    sweep(f0, f1, ms, { delay = 0, gain = 0.25, type = 'sine' } = {}) {
      if (!ac) return; const t = ac.currentTime + delay / 1000 + 0.02, d = ms / 1000, edge = Math.min(0.008, d / 4);
      const o = ac.createOscillator(), g = ac.createGain(); o.type = type;
      o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + edge); g.gain.setValueAtTime(gain, t + d - edge); g.gain.linearRampToValueAtTime(0, t + d);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + 0.02);
    },
    tone(f, ms, o) { audio.sweep(f, f, ms, o); },
    cue(ok) { if (!data.settings.sound) return; if (ok) { audio.tone(660, 70, { gain: .08 }); audio.tone(880, 110, { delay: 70, gain: .08 }); } else audio.tone(196, 160, { gain: .08, type: 'triangle' }); },
  };

  /* ---------- one trial's context ---------- */
  const stopped = () => new DOMException('Trial stopped', 'AbortError');
  const makeCtx = (stage, level, signal, practice) => {
    const live = () => { if (signal.aborted) throw stopped(); };
    const wait = start => new Promise((res, rej) => {
      if (signal.aborted) return rej(stopped());
      let undo; const off = () => { signal.removeEventListener('abort', bad); undo && undo(); };
      const bad = () => { off(); rej(stopped()); }, ok = v => { off(); res(v); };
      signal.addEventListener('abort', bad); undo = start(ok);
    });
    const ctx = {
      stage, level, signal, practice, audio, testing,
      reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
      wait, live,
      sleep: ms => wait(ok => { const t = setTimeout(ok, ms * scale); return () => clearTimeout(t); }),
      /* Put something on screen just before calling this: resolves once it has really been shown for ms. */
      flash: ms => wait(ok => { let id, t0 = null; const f = t => { if (t0 === null) t0 = t; if (t - t0 >= ms * scale - 6) ok(); else id = requestAnimationFrame(f); }; id = requestAnimationFrame(f); return () => cancelAnimationFrame(id); }),
      /* Calls step(elapsedMs, deltaMs) each frame for ms. */
      animate: (ms, step) => wait(ok => { let id, t0 = null, last = 0; const f = t => { if (t0 === null) t0 = t; const e = Math.min(ms, (t - t0) / scale); step(e, e - last); last = e; if (e >= ms) ok(); else id = requestAnimationFrame(f); }; id = requestAnimationFrame(f); return () => cancelAnimationFrame(id); }),
      say(text) { let p = stage.querySelector(':scope > .say'); if (!p) { p = document.createElement('p'); p.className = 'say'; p.setAttribute('role', 'status'); stage.prepend(p); } p.textContent = text; return p; },
      /* Tells test/play.js the right answer: a DOM element to click, a key to press, or an array of either, in order. */
      expect(answer) { if (testing) Brain.answer = { answer, at: performance.now() }; },
      /* Buttons under the stage content; number keys work too. Resolves {value, ok, ms}.
         options: [{value, label} or {value, html, label}]  opts: {correct, cols, into, className, limit, mark} */
      choose(options, { correct, cols, into = stage, className = '', limit = 0, mark = true } = {}) {
        const box = document.createElement('div'); box.className = 'choices ' + className;
        box.style.setProperty('--cols', cols || Math.min(options.length, 4));
        const btns = options.map((o, i) => {
          const b = document.createElement('button'); b.type = 'button'; b.className = 'choice';
          if (o.html) { b.innerHTML = o.html; b.setAttribute('aria-label', o.label || String(o.value)); } else b.textContent = o.label ?? o.value;
          if (options.length <= 9) { const k = document.createElement('kbd'); k.textContent = i + 1; k.setAttribute('aria-hidden', 'true'); b.append(k); }
          box.append(b); return b;
        });
        into.append(box);
        const right = options.findIndex(o => o.value === correct);
        if (right >= 0) ctx.expect(btns[right]);
        const t0 = performance.now();
        return wait(ok => {
          let timer;
          const done = i => {
            btns.forEach(b => b.disabled = true);
            if (mark && right >= 0) { btns[right].classList.add('right'); if (i >= 0 && i !== right) btns[i].classList.add('wrong'); }
            ok({ value: i < 0 ? null : options[i].value, ok: i === right && right >= 0, ms: performance.now() - t0 });
          };
          btns.forEach((b, i) => b.addEventListener('click', () => done(i)));
          const key = e => { const i = +e.key - 1; if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && options.length <= 9 && i >= 0 && i < options.length) { e.preventDefault(); done(i); } };
          document.addEventListener('keydown', key);
          if (limit) timer = setTimeout(() => done(-1), testing ? Math.max(limit, 1500) : limit);
          return () => { document.removeEventListener('keydown', key); clearTimeout(timer); };
        });
      },
      /* First of several keys (e.key values, lower case for letters) or elements. Resolves {value, ms}; value null at the limit.
         inputs: {left: {keys: ['ArrowLeft'], el}, ...} */
      input(inputs, { limit = 0 } = {}) {
        const t0 = performance.now();
        return wait(ok => {
          const undo = []; let timer; const done = value => ok({ value, ms: performance.now() - t0 });
          const key = e => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; for (const n in inputs) if ((inputs[n].keys || []).includes(k)) { e.preventDefault(); return done(n); } };
          document.addEventListener('keydown', key); undo.push(() => document.removeEventListener('keydown', key));
          for (const n in inputs) if (inputs[n].el) { const h = e => { e.preventDefault(); done(n); }; inputs[n].el.addEventListener('pointerdown', h); inputs[n].el.addEventListener('click', h); undo.push(() => { inputs[n].el.removeEventListener('pointerdown', h); inputs[n].el.removeEventListener('click', h); }); }
          if (limit) timer = setTimeout(() => done(null), testing ? Math.max(limit, 1500) : limit);
          return () => { undo.forEach(f => f()); clearTimeout(timer); };
        });
      },
    };
    return ctx;
  };

  /* ---------- a session: warm-up, then trials whose level follows the player ----------
     Right answers raise the level a third of a step and wrong ones lower it a full step,
     which settles near 75% correct. Until the first miss it climbs a full step, to find the level fast. */
  const nextLevel = (level, ok, climbing) => clamp(ok ? level + (climbing ? 1 : 1 / 3) : level - 1, 1, MAX);
  const run = (ex, stage, on) => {
    let ctl = null, paused = false, ended = false, wake = null;
    const first = !stats.of(ex.id).length, practice = first ? 2 : 0;
    const total = Math.max(6, Math.round(ex.trials * LENGTH[data.settings.length]));
    const memo = {};                                             // an exercise may keep things between trials here
    const once = async (level, isPractice, index) => {
      for (;;) {
        if (ended) throw stopped();
        if (paused) await new Promise(r => wake = r);
        if (ended) throw stopped();
        ctl = new AbortController(); stage.replaceChildren(); stage.className = 'stage ex-' + ex.id; stage.removeAttribute('style');
        try { const ctx = makeCtx(stage, Math.round(level), ctl.signal, isPractice); ctx.memo = memo; ctx.index = index; const r = await ex.trial(ctx); ctx.live(); await on.feedback(!!r.correct, ctx); return r; }
        catch (e) { if (e.name !== 'AbortError') throw e; }      // paused: play a fresh trial on resume
        finally { ctl.abort(); }
      }
    };
    const go = async () => {
      for (let i = 0; i < practice; i++) { on.progress({ practice: true, i, total: practice, level: 1 }); await once(1, true, i); }
      let level = stats.startLevel(ex.id), climbing = true, best = 1; const levels = [], times = []; let right = 0;
      for (let i = 0; i < total; i++) {
        on.progress({ practice: false, i, total, level: Math.round(level) });
        const r = await once(level, false, i);
        levels.push(level); if (r.correct) { right++; best = Math.max(best, Math.round(level)); if (r.ms) times.push(r.ms); } else climbing = false;
        level = nextLevel(level, r.correct, climbing);
      }
      const at = Date.now();
      return { id: `s-${at}-${Math.random().toString(36).slice(2, 8)}`, ex: ex.id, at, day: dayKey(at), level: +mean(levels.slice(Math.floor(total / 2))).toFixed(2), best, acc: right / total, trials: total, ms: Math.round(median(times)) };
    };
    return {
      done: go(),
      pause() { if (ended) return; paused = true; ctl && ctl.abort(); },
      resume() { paused = false; wake && wake(); wake = null; },
      end() { ended = true; ctl && ctl.abort(); wake && wake(); },
    };
  };

  const Brain = window.Brain = { SKILLS, MAX, exercises: list, byId, register, store, stats, audio, run, connect, testing, nextLevel, dayKey, addDays,
    util: { esc, clamp, lerp, geo, rand, int, pick, shuffle, sample, mean, median } };
})();
