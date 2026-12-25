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
  /* What a lesson leans on when the focus setting is on. */
  const FOCUS = { memory: ['path-back', 'echo-cards', 'name-faces', 'what-changed'], awareness: ['look-around', 'side-glance', 'flock', 'way-home'] };
  const QUIET = ['path-back', 'name-faces', 'next-shape', 'turnabout', 'look-around', 'what-changed'];         // unhurried enough for the evening
  const LENGTH = { short: 0.6, standard: 1, long: 1.5 };
  const list = [], plans = {};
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
  const DEFAULTS = { length: 'standard', sound: true, haptics: true, daily: 20, calm: true, evening: 21, focus: true, listen: true, wear: '', resetAt: 0, resetSet: 0 };
  const DAILY = [20, 40, 80, 120];                                // XP a day to choose from
  const EVENINGS = [0, 19, 20, 21, 22, 23], WEAR = ['glasses', 'scarf', 'cap', 'party'];
  const listeners = new Set();
  let data = { owner: null, settings: { ...DEFAULTS }, sessions: [], events: [] };
  let remote = null, where = 'browser';
  const num = v => typeof v === 'number' && isFinite(v);
  const cleanSession = s => {
    if (!s || typeof s.id !== 'string' || !/^[\w-]{1,60}$/.test(s.id) || typeof s.ex !== 'string' || !num(s.at) || !num(s.level) || !num(s.acc)) return null;
    return { id: s.id, ex: s.ex, at: s.at, day: /^\d{4}-\d\d-\d\d$/.test(s.day) ? s.day : dayKey(s.at), level: clamp(s.level, 1, MAX),
      best: num(s.best) ? clamp(s.best, 1, MAX) : clamp(s.level, 1, MAX), acc: clamp(s.acc, 0, 1), trials: num(s.trials) ? s.trials : 0, ms: num(s.ms) ? s.ms : 0,
      ...(num(s.next) && { next: clamp(s.next, 1, MAX) }), ...(s.climb === true && { climb: true }), ...(s.lesson === true && { lesson: true }), ...(Array.isArray(s.miss) && s.miss.length && { miss: s.miss.filter(num).slice(0, 60).map(l => clamp(Math.round(l), 1, MAX)) }), ...(num(s.combo) && { combo: clamp(Math.round(s.combo), 0, 999) }) };
  };
  /* Everything else that happened: a finished lesson, an opened chest, a bought streak freeze.
     XP, gems, streaks and quests are all worked out from these and the sessions, so two devices merge cleanly. */
  const cleanEvent = e => {
    if (!e || typeof e.id !== 'string' || !/^e-[\w-]{1,60}$/.test(e.id) || !['lesson', 'chest', 'freeze', 'breathe', 'mind', 'wear', 'check'].includes(e.kind) || !num(e.at)) return null;
    if (e.kind === 'check' && !['words', 'speed', 'span', 'slips'].every(k => num(e[k]))) return null;
    return { id: e.id, kind: e.kind, at: e.at, day: /^\d{4}-\d\d-\d\d$/.test(e.day) ? e.day : dayKey(e.at), ...(e.kind === 'lesson' && { combo: num(e.combo) ? clamp(Math.round(e.combo), 0, 999) : 0 }),
      ...(e.kind === 'check' && { words: clamp(Math.round(e.words), 0, 12), speed: clamp(Math.round(e.speed), 0, 200), span: clamp(Math.round(e.span), 0, 16), slips: clamp(Math.round(e.slips), 0, 24) }) };
  };
  /* `now` caps every stamp, so a clock that runs fast on one device cannot outrank a later change made here. */
  const cleanSettings = (s, now = Date.now()) => {
    const o = { ...DEFAULTS };
    if (s && LENGTH[s.length]) o.length = s.length;
    if (s && typeof s.sound === 'boolean') o.sound = s.sound;
    if (s && DAILY.includes(s.daily)) o.daily = s.daily;
    for (const k of ['calm', 'focus', 'haptics', 'listen']) if (s && typeof s[k] === 'boolean') o[k] = s[k];
    if (s && EVENINGS.includes(s.evening)) o.evening = s.evening;
    if (s && WEAR.includes(s.wear)) o.wear = s.wear;
    if (s && s.times && typeof s.times === 'object') o.times = Object.fromEntries(Object.keys(DEFAULTS).filter(k => num(s.times[k])).map(k => [k, Math.min(s.times[k], now)]));
    else if (s && num(s.setAt)) o.times = Object.fromEntries(Object.keys(DEFAULTS).filter(k => k in s).map(k => [k, Math.min(s.setAt, now)]));      // an earlier version kept one time for all settings
    // Clocks can be wrong: a reset from the future would swallow everything played after it.
    if (s && num(s.resetAt)) { o.resetAt = Math.min(s.resetAt, now); o.resetSet = num(s.resetSet) ? Math.min(s.resetSet, now) : o.resetAt; }
    return o;
  };
  const past = s => { const now = Date.now(); if (s && s.at > now) { s.at = now; s.day = dayKey(now); } return s; };
  const tidy = () => {
    const seen = new Map();
    for (const raw of data.sessions) { const s = past(cleanSession(raw)); if (s && s.at > data.settings.resetAt) seen.set(s.id, s); }
    data.sessions = [...seen.values()].sort((a, b) => a.at - b.at);
    const ev = new Map();
    for (const raw of data.events) { const e = past(cleanEvent(raw)); if (e && e.at > data.settings.resetAt) ev.set(e.id, e); }
    data.events = [...ev.values()].sort((a, b) => a.at - b.at);
  };
  const saveLocal = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch { return false; } };
  const changed = () => { tidy(); const ok = saveLocal(); listeners.forEach(f => f()); return ok; };
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (raw) data = { owner: raw.owner || null, settings: cleanSettings(raw.settings), sessions: Array.isArray(raw.sessions) ? raw.sessions : [], events: Array.isArray(raw.events) ? raw.events : [] };
    tidy();
  } catch { /* storage blocked or damaged: start empty */ }

  /* Another tab saved something: take in what it has, so neither overwrites the other. */
  addEventListener('storage', e => {
    if (e.key !== KEY || !e.newValue) return;
    try {
      const raw = JSON.parse(e.newValue); if (data.owner && raw.owner !== data.owner) return;
      data = { owner: raw.owner || null, settings: cleanSettings(raw.settings), sessions: [...data.sessions, ...raw.sessions], events: [...data.events, ...raw.events] };
      tidy(); listeners.forEach(f => f());
    } catch { /* not ours */ }
  });

  let queue = Promise.resolve();
  const push = (id, value) => { if (remote) queue = queue.then(() => remote.doc(id).set(value)).catch(() => { where = 'browser'; listeners.forEach(f => f()); }); };
  /* Each setting keeps the time it was changed, so the newest choice wins one by one. The latest erase or restore wins as a pair. */
  const blend = (mine, theirs) => {
    const t = mine.times || {}, u = theirs.times || {}, out = {}, times = {};
    for (const k of Object.keys(DEFAULTS)) { const won = (t[k] || 0) > (u[k] || 0); out[k] = won ? mine[k] : theirs[k]; if (t[k] || u[k]) times[k] = Math.max(t[k] || 0, u[k] || 0); }
    const erase = mine.resetSet > theirs.resetSet ? mine : theirs;
    return { ...out, resetAt: erase.resetAt, resetSet: erase.resetSet, times };
  };
  /* This page may be out of date, so read the account's settings before writing over them. */
  const pushPrefs = (at = Date.now()) => {
    if (!remote) return;
    const asked = at - 1;                                      // just before the change being saved, so that change wins
    queue = queue.then(async () => {
      const ref = remote.doc('prefs'), snap = await ref.get();
      if (snap.metadata && snap.metadata.fromCache) throw new Error('no answer');
      const was = JSON.stringify(cleanSettings(data.settings)); if (snap.exists) data.settings = blend(data.settings, cleanSettings(snap.data(), asked));
      const now = JSON.stringify(cleanSettings(data.settings)); await ref.set(JSON.parse(now)); if (now !== was) changed();
    }).catch(() => { where = 'browser'; listeners.forEach(f => f()); });
  };
  let syncing = null, readAt = 0;
  const connect = () => syncing ||= read().finally(() => { syncing = null; });
  const read = async () => {
    if (!window.claude || !window.claude.use) return;
    try {
      const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
      const id = db && user && await user.id();
      if (!id) return;
      const col = db.collection('data/users/' + id);
      const snap = await col.get();
      if (snap.metadata && snap.metadata.fromCache) return;       // not a real answer; stay local
      if (data.owner && data.owner !== id) data = { owner: id, settings: { ...DEFAULTS }, sessions: [], events: [] };
      data.owner = id;
      const have = new Set(); let saved = null, early = false;
      snap.docs.forEach(d => { if (d.id === 'prefs') { const raw = d.data(); saved = cleanSettings(raw); early = [raw.resetAt, raw.resetSet, ...Object.values(raw.times || {})].some(v => v > Date.now()); } else { have.add(d.id); (d.id.startsWith('e-') ? data.events : data.sessions).push(d.data()); } });
      if (saved) data.settings = cleanSettings(blend(data.settings, saved)); const ahead = !saved || early || JSON.stringify(data.settings) !== JSON.stringify(saved);
      tidy();
      remote = { doc: k => db.doc('data/users/' + id + '/' + k) };
      where = 'account'; if (ahead) pushPrefs();
      const all = [...data.sessions, ...data.events];
      all.filter(s => !have.has(s.id)).forEach(s => push(s.id, s));
      const keep = new Set(all.map(s => s.id));
      have.forEach(k => { if (!keep.has(k)) queue = queue.then(() => remote.doc(k).delete()).catch(() => {}); });
      readAt = Date.now(); changed();
    } catch { /* stay local */ }
  };
  /* Another device may have played while this page sat open. */
  const refresh = () => { if (Date.now() - readAt > 20000) connect(); };

  const store = {
    get settings() { return data.settings; },
    get sessions() { return data.sessions; },
    get events() { return data.events; },
    get where() { return where; },
    onChange: f => listeners.add(f),
    set(patch) { const at = Date.now(); data.settings = cleanSettings({ ...data.settings, ...patch, times: { ...data.settings.times, ...Object.fromEntries(Object.keys(patch).map(k => [k, at])) } }); changed(); pushPrefs(at); },
    add(s) { data.sessions.push(s); const ok = changed(); push(s.id, s); return ok || !!remote; },
    log(kind, more = {}) { const at = Date.now(), e = { id: `e-${kind}-${at}-${Math.random().toString(36).slice(2, 7)}`, kind, at, day: dayKey(at), ...more }; data.events.push(e); const ok = changed(); push(e.id, e); return ok || !!remote; },
    reset() {
      const at = Date.now(), ids = [...data.sessions, ...data.events].map(s => s.id);
      data.sessions = []; data.events = []; data.settings = { ...data.settings, resetAt: at, resetSet: at };
      changed(); pushPrefs(at);
      if (remote) ids.forEach(k => { queue = queue.then(() => remote.doc(k).delete()).catch(() => {}); });
    },
    export: () => JSON.stringify({ app: 'sixfold', version: 2, sessions: data.sessions, events: data.events }),
    import(text) {
      let o; try { o = JSON.parse(text); } catch { return { error: 'That is not a Sixfold backup. Paste the whole text you copied.' }; }
      if (!o || o.app !== 'sixfold' || !Array.isArray(o.sessions)) return { error: 'That is not a Sixfold backup. Paste the whole text you copied.' };
      const have = new Set(data.sessions.map(s => s.id));
      const fresh = o.sessions.map(cleanSession).filter(s => s && !have.has(s.id));
      const known = new Set(data.events.map(e => e.id)), freshEv = (Array.isArray(o.events) ? o.events : []).map(cleanEvent).filter(e => e && !known.has(e.id));
      if (!fresh.length && !freshEv.length) return { added: 0 };
      // An import after a reset must bring old sessions back.
      const at = Date.now(), oldest = [...fresh, ...freshEv].reduce((m, s) => Math.min(m, s.at), Infinity);
      if (oldest <= data.settings.resetAt) { data.settings.resetAt = oldest - 1; data.settings.resetSet = at; }
      data.sessions.push(...fresh); data.events.push(...freshEv); changed(); pushPrefs(at); [...fresh, ...freshEv].forEach(s => push(s.id, s));
      return { added: fresh.length + freshEv.length };
    },
  };

  /* ---------- figures drawn from sessions ---------- */
  const stats = {
    of: id => data.sessions.filter(s => s.ex === id),
    level(id) { const a = stats.of(id).slice(-3); return a.length ? mean(a.map(s => s.level)) : null; },
    skill(id) { const a = list.filter(e => e.skill === id).map(e => stats.level(e.id)).filter(v => v !== null); return a.length ? mean(a) : null; },
    days: () => new Set([...data.sessions, ...data.events.filter(isBreak)].map(s => s.day)),      // a calm break counts as showing up
    streak: () => stats.run().n,
    week() { const t = dayKey(), wd = (new Date().getDay() + 6) % 7, d = stats.days(), ice = stats.run().frozen; return Array.from({ length: 7 }, (_, i) => { const key = addDays(t, i - wd); return { key, done: d.has(key), ice: ice.has(key), today: key === t, future: key > t }; }); },
    startLevel(id) { const l = stats.of(id).at(-1); return !l ? 1 : l.next ?? clamp(Math.floor(l.level) - 1, 1, MAX); },
    /* The exercises of one lesson. `day` counts from 0; `last` says when each was last used, `met` counts pairs used together.
       With the focus setting on: memory, awareness, one of the rest, memory again, then awareness or one of the rest in turn.
       With it off: five of the six skills. In the first two weeks new exercises arrive a few at a time. */
    pickLesson(day, focus, last, met = () => 0) {
      const rest = list.filter(e => !FOCUS.memory.includes(e.id) && !FOCUS.awareness.includes(e.id)).map(e => e.id), open = day < 7 ? 3 : day < 14 ? 4 : 99, out = [];
      const M = FOCUS.memory, A = FOCUS.awareness, slots = focus ? [M, A, rest, M, day % 2 ? A : rest].map(g => g.filter(byId).slice(0, open)) : SKILLS.filter((_, i) => i !== day % SKILLS.length).map(s => list.filter(e => e.skill === s.id).map(e => e.id));
      for (const g of slots) { const id = g.filter(id => !out.includes(id)).sort((x, y) => mean(out.map(o => met(x, o))) - mean(out.map(o => met(y, o))) + (last(x) - last(y)) * (day < 14 ? 100 : 1) || g.indexOf(x) - g.indexOf(y))[0]; if (id) out.push(id); }
      return out;
    },
    /* The program's exercises for a day. The same day always gets the same ones, on every device. */
    lessonPlan(day, focus = data.settings.focus) {
      const table = plans[focus] ||= { days: [], last: {}, met: {} }, pair = (x, y) => [x, y].sort().join();
      while (table.days.length <= day) {
        const d = table.days.length, ids = stats.pickLesson(d, focus, id => table.last[id] ?? -99, (x, y) => table.met[pair(x, y)] || 0);
        ids.forEach((x, i) => { table.last[x] = d; ids.slice(i + 1).forEach(y => { const k = pair(x, y); table.met[k] = (table.met[k] || 0) + 1; }); }); table.days.push(ids);
      }
      return table.days[day];
    },
    /* What is left of the current lesson: today's from the program, or a bonus one built from what was played longest ago. */
    plan() {
      const at = game.today(), parts = game.parts(), done = parts.map(s => s.ex), before = data.sessions.filter(s => !parts.includes(s));
      const order = id => before.reduce((m, s, i) => s.ex === id ? i : m, -1), group = id => FOCUS.memory.includes(id) ? 1 : FOCUS.awareness.includes(id) ? 2 : 3;
      const left = [...(at.done ? stats.pickLesson(14 + game.lessons(), data.settings.focus, order) : stats.lessonPlan(at.n))];
      // A part may have been swapped for another exercise, so match by exercise, then by kind, then by place.
      for (const id of done) { let i = left.indexOf(id); if (i < 0) i = left.findIndex(x => group(x) === group(id) && byId(x).audio); if (i < 0) i = left.findIndex(x => group(x) === group(id)); left.splice(Math.max(0, i), 1); }
      if (night()) left.forEach((id, i) => { if (!QUIET.includes(id)) { const free = QUIET.filter(x => byId(x) && !left.includes(x) && !done.includes(x)).sort((x, y) => (group(x) !== group(id)) - (group(y) !== group(id)) || order(x) - order(y)); if (free.length) left[i] = free[0]; } });
      if (!data.settings.listen) left.forEach((id, i) => { if (byId(id).audio) left[i] = stats.instead(byId(id), [...done, ...left])?.id || id; });
      return left.map(byId);
    },
    /* A silent exercise to play in place of one that needs sound: the same kind, and not already in this lesson. */
    instead(ex, used) {
      const kind = id => FOCUS.memory.includes(id) ? 1 : FOCUS.awareness.includes(id) ? 2 : 3, free = list.filter(e => !e.audio && !used.includes(e.id));
      return free.find(e => kind(e.id) === kind(ex.id)) || free[0];
    },
    /* How far an exercise has moved since the player settled in: the last three sessions against the third to fifth.
       The first two are left out because the level is still climbing up from 1. */
    gain(id) { const a = stats.of(id).map(s => s.level); return a.length < 8 ? null : mean(a.slice(-3)) - mean(a.slice(2, 5)); },
    /* The average over exercises, not the best one: picking the best of many would show a gain by luck alone. */
    gains() { const g = list.map(e => stats.gain(e.id)).filter(v => v !== null); return { n: g.length, by: g.length ? mean(g) : 0 }; },
    /* Walks day by day from the first training day. A missed day uses up a freeze if one is held. Today never breaks a streak. */
    run() {
      const d = stats.days(), today = dayKey(), buys = data.events.filter(e => e.kind === 'freeze'), frozen = new Set();
      let n = 0, held = 0, best = 0; const first = [...d, ...buys.map(e => e.day)].sort()[0];
      if (first) for (let k = first; k <= today; k = addDays(k, 1)) {
        held = Math.min(MAX_FREEZES, held + buys.filter(e => e.day === k).length);
        if (d.has(k)) n++; else if (k < today && n) { if (held) { held--; frozen.add(k); } else n = 0; }
        best = Math.max(best, n);
      }
      return { n, held, frozen, best };
    },
  };

  /* ---------- XP, gems, quests and badges, all worked out from the record ---------- */
  const LESSONS = 7, PARTS = 5, WEAR_PRICE = 40, CHEST_AFTER = 4, FREEZE = 50, MAX_FREEZES = 2;      // seven lessons to a week of the program, a chest after the fourth, five exercises to a lesson
  const PAY = { lesson: 5, quest: 10, chest: 20 };
  const QUESTS = [
    { id: 'one', name: 'Finish a lesson', goal: 1, of: d => d.lessons },
    { id: 'xp', name: 'Earn 30 XP', goal: 30, of: d => d.xp },
    { id: 'skills', name: 'Train 3 different skills', goal: 3, of: d => d.skills },
    { id: 'breathe', name: 'Take a calm break', goal: 1, of: d => d.breaths },
    { id: 'aware', name: 'Play an awareness exercise', goal: 1, of: d => d.aware },
  ];
  const xpOf = s => Math.round((s.lesson ? 10 : 20) * s.acc);            // up to 10 XP in a lesson, 20 for a full solo session
  const lessonXp = e => 10 + (e.combo >= 8 ? 5 : 0);                     // for finishing, and for a run of eight
  const game = {
    LESSONS, PARTS, WEAR, WEAR_PRICE, EVENINGS, CHEST_AFTER, FREEZE, MAX_FREEZES, DAILY, PAY, xpOf, lessonXp,
    /* Where the program stands. It moves on by one lesson per day at most, and a missed day moves nothing. */
    lessonDays: () => new Set(data.events.filter(e => e.kind === 'lesson').map(e => e.day)),
    today() { const d = game.lessonDays(), done = d.has(dayKey()); return { n: d.size - (done ? 1 : 0), done, total: d.size }; },
    /* The program's three stages: weeks 1 to 4, 5 to 9, and 10 on. Each one has more stretch rounds. */
    stage: (n = game.today().n) => n < 28 ? 0 : n < 63 ? 1 : 2,
    stretches: (n = game.today().n) => n < 7 || night() ? 0 : game.stage(n) + 1,
    /* Check-ins: one at the start, then one for every 28 lesson days. */
    checks: () => data.events.filter(e => e.kind === 'check'),
    thoughts: () => data.events.filter(e => e.kind === 'mind').length,
    checkDue() { const c = game.checks(), days = [...game.lessonDays()].sort(); return !c.length || days.filter(k => k > c.at(-1).day).length >= 28; },
    checkIn() { const c = game.checks(), days = [...game.lessonDays()]; return c.length ? Math.max(0, 28 - days.filter(k => k > c.at(-1).day).length) : 0; },
    lessons: () => data.events.filter(e => e.kind === 'lesson').length,
    chests: () => new Set(data.events.filter(e => e.kind === 'chest').map(e => e.id)),
    day(key = dayKey()) {
      const s = data.sessions.filter(x => x.day === key), l = data.events.filter(e => e.kind === 'lesson' && e.day === key);
      return { lessons: l.length, xp: s.reduce((n, x) => n + xpOf(x), 0) + l.reduce((n, e) => n + lessonXp(e), 0), skills: new Set(s.map(x => byId(x.ex)?.skill)).size, combo: l.reduce((m, e) => Math.max(m, e.combo), 0), aware: s.filter(x => FOCUS.awareness.includes(x.ex)).length, breaths: data.events.filter(e => isBreak(e) && e.day === key).length };
    },
    quests(key = dayKey()) {
      const n = Math.floor(Date.parse(key + 'T12:00:00Z') / 864e5), d = game.day(key);
      return [QUESTS[0], QUESTS[1 + n % 2], QUESTS[3 + n % 2]].map(q => ({ id: q.id, name: q.name, goal: q.goal, have: Math.min(q.goal, q.of(d)), done: q.of(d) >= q.goal }));
    },
    xp: () => data.sessions.reduce((n, s) => n + xpOf(s), 0) + data.events.reduce((n, e) => n + (e.kind === 'lesson' ? lessonXp(e) : 0), 0),
    gems() {
      const quests = [...stats.days()].reduce((n, k) => n + game.quests(k).filter(q => q.done).length, 0);
      // Two devices can each spend the same gems before they sync, so never show less than none.
      return Math.max(0, data.events.reduce((n, e) => n + (e.kind === 'lesson' ? PAY.lesson : e.kind === 'freeze' ? -FREEZE : 0), 0) - game.owned().length * WEAR_PRICE + game.chests().size * PAY.chest + quests * PAY.quest);
    },
    /* XP so far this week against the same days last week: the only rival is you. */
    race() { const w = stats.week(), sum = back => w.filter(d => !d.future).reduce((n, d) => n + game.day(addDays(d.key, -back)).xp, 0); return { now: sum(0), before: sum(7) }; },
    openChest(unit) { if (game.lessonDays().size >= unit * LESSONS + CHEST_AFTER && !game.chests().has('e-chest-' + unit)) store.log('chest', { id: 'e-chest-' + unit }); },
    owned: () => WEAR.filter(w => data.events.some(e => e.id === 'e-wear-' + w)),
    buyWear(w) { if (!WEAR.includes(w) || game.owned().includes(w) || game.gems() < WEAR_PRICE) return false; store.log('wear', { id: 'e-wear-' + w }); store.set({ wear: w }); return true; },
    /* Exercises finished since the last whole lesson. A lesson left halfway picks up from here, but not a bonus lesson from an earlier day. */
    parts() { const last = data.events.reduce((m, e) => e.kind === 'lesson' ? Math.max(m, e.at) : m, 0), days = game.lessonDays(), t = dayKey(); return data.sessions.filter(s => s.lesson && s.at > last && byId(s.ex) && (s.day === t || !days.has(s.day))).slice(-(PARTS - 1)); },
    /* Chests that were earned but never opened, oldest first. */
    waiting() { const have = game.chests(), n = Math.floor((game.lessonDays().size - CHEST_AFTER) / LESSONS) + 1; return Array.from({ length: Math.max(0, n) }, (_, u) => u).filter(u => !have.has('e-chest-' + u)); },
    buyFreeze() { if (game.gems() < FREEZE || stats.run().held >= MAX_FREEZES) return false; store.log('freeze'); return true; },
    badges() {
      const r = stats.run(), combo = [...data.events, ...data.sessions].reduce((m, e) => Math.max(m, e.combo || 0), 0), top = list.reduce((m, e) => { const a = stats.of(e.id).map(s => s.level); return a.reduce((n, _, i) => Math.max(n, mean(a.slice(Math.max(0, i - 2), i + 1))), m); }, 0), tried = new Set(data.sessions.map(s => s.ex)).size;
      return [['first', 'First steps', 'Finish a lesson', game.lessons(), 1], ['ten', 'Regular', 'Finish 10 lessons', game.lessons(), 10], ['m1', 'A month in', 'Do a lesson on 30 days', game.lessonDays().size, 30], ['m2', 'Two months in', 'Do a lesson on 60 days', game.lessonDays().size, 60], ['m3', 'Thirteen weeks', 'Do a lesson on 91 days', game.lessonDays().size, 91],
        ['s3', 'Three in a row', 'Reach a 3-day streak', r.best, 3], ['s7', 'Full week', 'Reach a 7-day streak', r.best, 7], ['s30', 'Full month', 'Reach a 30-day streak', r.best, 30],
        ['b5', 'Deep breath', 'Take 5 calm breaks', data.events.filter(isBreak).length, 5], ['c10', 'On a roll', 'Get 10 right in a row', combo, 10], ['c20', 'Unshakable', 'Get 20 right in a row', combo, 20], ['all', 'All-rounder', `Try all ${list.length} exercises`, tried, list.length], ['l10', 'Sharp', 'Reach level 10 in an exercise', Math.floor(top), 10]]
        .map(([id, name, how, have, goal]) => ({ id, name, how, have: Math.min(have, goal), goal, done: have >= goal }));
    },
  };

  /* ---------- calm mode and evenings ----------
     Calm: no time limits, a gentler target, no harsh feedback. Evenings are always calm. */
  const night = () => { const h = new Date().getHours(), e = data.settings.evening; return !!e && (h >= e || h < 6); };
  const calm = () => data.settings.calm || night();

  /* ---------- sound ---------- */
  let ac = null;
  /* Everything plays through one limiter, so it can be loud without crackling. */
  let bus = null, rich = null, needed = false;
  const session = on => { try { if (navigator.audioSession) navigator.audioSession.type = on ? 'playback' : 'auto'; } catch { /* not here */ } };
  const out = () => {
    if (bus) return bus;
    bus = ac.createGain(); bus.gain.value = 1.6; const l = ac.createDynamicsCompressor(); l.threshold.value = -6; l.knee.value = 4; l.ratio.value = 12; l.attack.value = 0.002; l.release.value = 0.08;
    bus.connect(l).connect(ac.destination); rich = ac.createPeriodicWave(new Float32Array(5), new Float32Array([0, 1, 0.5, 0.3, 0.15])); return bus;
  };
  /* Some phones and apps silence live sound but still play files, so there is a second way: draw the notes into a small WAV
     and play that. `way` is what this device was found to need: 'file', 'live', or '' when nobody has tested it yet. */
  let way = '', fileOk = false, fault = ''; const reels = {};
  try { way = localStorage.getItem('sixfold.sound') || ''; } catch { /* storage blocked */ }
  const wav = notes => {
    const R = 44100, lead = 0.06, len = Math.max(0.05, ...notes.map(n => n.at + n.len)) + lead + 0.1, N = Math.ceil(len * R), mix = new Float32Array(N);
    for (const n of notes) {
      const k = Math.log(n.to / n.from), from = Math.round((n.at + lead) * R), M = Math.floor(n.len * R), edge = Math.min(0.008, n.len / 4);
      for (let i = 0; i < M && from + i < N; i++) {
        const t = i / R, turn = 2 * Math.PI * n.from * (k ? n.len / k * (Math.exp(k * t / n.len) - 1) : t), fade = Math.min(1, t / edge, (n.len - t) / edge) * (n.bell ? Math.exp(-6 * t / n.len) : 1);
        mix[from + i] += n.gain * fade * (Math.sin(turn) + 0.5 * Math.sin(2 * turn) + 0.3 * Math.sin(3 * turn)) / 1.5;
      }
    }
    const v = new DataView(new ArrayBuffer(44 + N * 2)), text = (at, s) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
    text(0, 'RIFF'); v.setUint32(4, 36 + N * 2, true); text(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, R, true); v.setUint32(28, R * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); text(36, 'data'); v.setUint32(40, N * 2, true);
    mix.forEach((x, i) => v.setInt16(44 + i * 2, clamp(x, -0.95, 0.95) * 32767, true));
    return URL.createObjectURL(new Blob([v.buffer], { type: 'audio/wav' }));
  };
  /* One lasting player each for tones and effects: phones only let a player start by itself after a tap has started it once. */
  const reel = async (name, notes) => {
    const p = reels[name] ||= new Audio(), old = p.src; p.src = wav(notes); p.volume = 1; if (old) URL.revokeObjectURL(old);
    const over = new Promise(ok => { p.onended = p.onerror = ok; });
    try { await p.play(); fileOk = true; } catch (e) { if (e.name !== 'AbortError') { fault = e.name; fileOk = false; } throw e; }
    return over;
  };
  /* Starting a player pauses the person's own music, so this waits until a file is really about to be needed. */
  const woken = {}, prime = name => { if (!woken[name]) { woken[name] = true; reel(name, []).catch(e => { if (e.name !== 'AbortError') woken[name] = false; }); } };
  let batch = null;
  const audio = {
    get way() { return way; },
    keep(w) { way = w; try { localStorage.setItem('sixfold.sound', w); } catch { /* storage blocked */ } },
    /* What this page can see about sound, for a bug report. */
    report: () => `live ${ac ? `${ac.state} ${ac.sampleRate}` : 'off'}, file ${fault || (fileOk ? 'played' : 'not tried')}, ${/iPhone|iPad/.test(navigator.userAgent) ? 'iPhone' : /Android/.test(navigator.userAgent) ? 'Android' : 'computer'}`,
    /* Gliding tones, as [{ from, to, ms, delay }]. Resolves when they are over. Files first, since they are heard most often. */
    async tones(list, by = way || 'file') {
      if (by === 'file') try { await reel('tones', list.map(n => ({ from: n.from, to: n.to, len: n.ms / 1000, at: (n.delay || 0) / 1000, gain: 0.9 }))); return; } catch (e) { if (e.name === 'AbortError') return; /* otherwise it was refused: play it live */ }
      list.forEach(n => audio.sweep(n.from, n.to, n.ms, { delay: n.delay })); await new Promise(ok => setTimeout(ok, Math.max(...list.map(n => n.ms + (n.delay || 0)))));
    },
    /* For an exercise that needs sound: ask iPhones to play it even in silent mode. Effects leave silent mode alone. */
    loud(on) { needed = on; session(on); },
    /* Two slow, clear tones, one up and one down, to check that sound works. */
    async test(by) { session(true); audio.unlock(); await Promise.race([audio.tones([{ from: 600, to: 1400, ms: 600 }, { from: 1400, to: 600, ms: 600, delay: 900 }], by), new Promise(ok => setTimeout(ok, 3000))]); if (!needed) session(false); },
    /* Call from the tap that starts something with tones. */
    prime() { if (way !== 'live') prime('tones'); },
    unlock() { if (way === 'file' && data.settings.sound && !night()) prime('effects'); try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume().catch(() => {}); } catch { ac = null; } },
    get ready() { return fileOk && way !== 'live' || !!ac && ac.state === 'running'; },
    /* A tone gliding from f0 to f1 Hz over ms, starting `delay` ms from now. */
    sweep(f0, f1, ms, { delay = 0, gain = 0.55 } = {}) {
      if (!ac) return; const to = out(), t = ac.currentTime + delay / 1000 + 0.02, d = ms / 1000, edge = Math.min(0.008, d / 4);
      const o = ac.createOscillator(), g = ac.createGain(); o.setPeriodicWave(rich);             // a few overtones, because phone speakers barely play low pure tones
      o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + edge); g.gain.setValueAtTime(gain, t + d - edge); g.gain.linearRampToValueAtTime(0, t + d);
      o.connect(g).connect(to); o.start(t); o.stop(t + d + 0.02);
    },
    tone(f, ms, o) { audio.sweep(f, f, ms, o); },
    /* A soft bell: a note with a quick start and a long fade. */
    bell(f, { delay = 0, gain = 0.12, len = 350 } = {}) {
      if (way === 'file') {                                      // gather the notes of one effect into one file
        if (!batch) { batch = []; queueMicrotask(() => { const b = batch; batch = null; reel('effects', b).catch(() => {}); }); }
        return void batch.push({ from: f, to: f, len: len / 1000, at: delay / 1000, gain: gain * 3, bell: true });
      }
      if (!ac) return; const to = out(), t = ac.currentTime + delay / 1000 + 0.01;
      for (const [k, v] of [[1, 1], [2, 0.3], [3, 0.08]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain * v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len / 1000 / k); o.connect(g).connect(to); o.start(t); o.stop(t + len / 1000 + 0.05); }
    },
  };

  /* ---------- feedback you hear and feel ----------
     Each effect is [sound, vibration pattern in ms]. Right answers climb a scale as they add up. */
  const SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319];
  const run4 = (fs, gap, o) => fs.forEach((f, i) => audio.bell(f, { delay: i * gap, ...o }));
  const FX = {
    tap: [() => audio.bell(440, { gain: 0.035, len: 70 }), 8],
    right: [n => { const i = Math.min(Math.max(n, 1), SCALE.length) - 1; run4([SCALE[i], SCALE[i] * 1.5], 85); }, 18],
    streak: [n => run4([523, 659, 784, 1047, 1319].map(f => f * (n > 5 ? 1.122 : 1)), 65), [18, 40, 18, 40, 34]],
    miss: [() => calm() ? audio.bell(294, { gain: 0.05, len: 260 }) : run4([330, 247], 110, { gain: 0.09, len: 240 }), [28, 50, 28]],
    count: [i => audio.bell(700 + i * 45, { gain: 0.03, len: 60 }), 5],
    done: [() => run4([523, 659, 784, 1047, 784, 1047], 105, { len: 600 }), [30, 60, 30, 60, 90]],
    reward: [() => run4([784, 988, 1175, 1568], 80, { len: 500 }), [20, 45, 45]],
    chest: [() => run4([392, 523, 659, 784, 1047, 1319, 1568, 2093], 60, { gain: 0.09, len: 550 }), [60, 60, 20, 30, 20, 30, 60]],
    breath: [null, 45],
  };
  /* iPhones have no vibration API. Flipping a native switch gives a light tick on some iOS versions, so try that there. */
  let flip = null;
  const buzz = pattern => {
    if (!data.settings.haptics) return;
    try {
      if (navigator.vibrate) return void navigator.vibrate(pattern);
      if (!/iPhone|iPad/.test(navigator.userAgent)) return;
      if (!flip) { flip = document.createElement('label'); flip.setAttribute('aria-hidden', 'true'); flip.style.display = 'none'; flip.innerHTML = '<input type="checkbox" switch tabindex="-1">'; document.head.append(flip); }
      flip.click();
    } catch { /* no haptics here */ }
  };
  const fx = (name, n = 1) => {
    const [sound, pattern] = FX[name];
    if (sound && data.settings.sound && !night()) sound(n);
    if (!night() || name === 'breath') buzz(pattern);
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
     Wrong answers lower the level a full step. Right ones raise it by CLIMB:
     a quarter of a step settles near 80% correct, and 0.4 near 71%. It stays the same for the whole program, so levels can be compared over time. Until the first miss it climbs a full step, to find the level fast. */
  const isBreak = e => e.kind === 'breathe' || e.kind === 'mind';
  const CLIMB = { calm: 1 / 4, full: 0.4 };
  const nextLevel = (level, ok, climbing) => clamp(ok ? level + (climbing ? 1 : CLIMB[calm() ? 'calm' : 'full']) : level - 1, 1, MAX);
  /* `ms` makes it a part of a lesson: it stops after the round in which that much playing time has passed, however fast the player is. */
  /* `redo` plays one round at each level given, for rounds missed earlier. It saves nothing and resolves with which were right. */
  const run = (ex, stage, on, { ms = 0, redo = null } = {}) => {
    let ctl = null, paused = false, ended = false, wake = null;
    const first = !stats.of(ex.id).length, practice = first ? 2 : 0;
    const total = ms ? Infinity : Math.max(6, Math.round(ex.trials * LENGTH[data.settings.length])), least = 3; let spent = 0;
    const memo = {};                                             // an exercise may keep things between trials here
    const once = async (level, isPractice, index) => {
      for (;;) {
        let t0;
        if (ended) throw stopped();
        if (paused) await new Promise(r => wake = r);
        if (ended) throw stopped();
        t0 = performance.now(); ctl = new AbortController(); stage.replaceChildren(); stage.className = 'stage ex-' + ex.id; stage.removeAttribute('style');
        try { const ctx = makeCtx(stage, Math.round(level), ctl.signal, isPractice); ctx.memo = memo; ctx.index = index; const r = await ex.trial(ctx); ctx.live(); await on.feedback(!!r.correct, ctx); return r; }
        catch (e) { if (e.name !== 'AbortError') throw e; }      // paused: play a fresh trial on resume
        finally { ctl.abort(); spent += (performance.now() - t0) / scale; }
      }
    };
    const second = async () => { const right = []; for (const [i, level] of redo.entries()) { on.progress({ practice: false, redo: redo.length - i, share: i / redo.length, level }); right.push(!!(await once(level, false, i)).correct); } return { right }; };
    const go = async () => { if (ex.audio) audio.loud(true); try { return await (redo ? second() : rounds()); } finally { if (ex.audio) audio.loud(false); } };
    const rounds = async () => {
      for (let i = 0; i < practice; i++) { on.progress({ practice: true, i, total: practice, level: 1 }); await once(1, true, i); }
      let level = stats.startLevel(ex.id), climbing = first || !!stats.of(ex.id).at(-1).climb, best = 1; const levels = [], times = [], miss = []; let right = 0;
      /* Stretch rounds, in lessons only: two levels up. They never move the level or count in the scores. */
      const reach = ms && !first ? game.stretches() : 0; let tried = 0, extra = 0;
      for (let i = 0; ms ? i < least || spent < ms : i < total; i++) {
        if (tried < reach && i >= 2 && spent / ms > (tried + 1) / (reach + 1)) {
          tried++; const up = Math.min(MAX, Math.round(level) + 2);
          on.progress({ practice: false, stretch: true, share: Math.min(0.95, spent / ms), level: up });
          if ((await once(up, false, i + extra++)).correct) best = Math.max(best, up);
        }
        on.progress({ practice: false, share: ms ? Math.min(0.95, spent / ms) : i / total, level: Math.round(level) });
        const r = await once(level, false, i + extra);
        levels.push(level); if (r.correct) { right++; best = Math.max(best, Math.round(level)); if (r.ms) times.push(r.ms); } else { climbing = false; miss.push(Math.round(level)); }
        level = nextLevel(level, r.correct, climbing);
      }
      const at = Date.now();
      return { id: `s-${at}-${Math.random().toString(36).slice(2, 8)}`, ex: ex.id, at, day: dayKey(at), level: +mean(levels.slice(Math.floor(levels.length / 2))).toFixed(2), best, acc: right / levels.length, trials: levels.length, ms: Math.round(median(times)), next: +level.toFixed(2), climb: climbing, lesson: !!ms, ...(miss.length && { miss }) };
    };
    return {
      done: go(),
      pause() { if (ended) return; paused = true; ctl && ctl.abort(); },
      resume() { paused = false; wake && wake(); wake = null; },
      end() { ended = true; ctl && ctl.abort(); wake && wake(); },
    };
  };

  /* Playing time of one exercise in a lesson. Five of these, with the screens between them and a second try at the misses, make 5 to 10 minutes. */
  const LESSON_MS = { short: 44000, standard: 58000, long: 66000 };
  const lessonMs = () => LESSON_MS[data.settings.length];

  const Brain = window.Brain = { makeCtx, fx, buzz, game, night, calm, FOCUS, lessonMs, SKILLS, MAX, exercises: list, byId, register, store, stats, audio, run, connect, refresh, get syncing() { return syncing; }, testing, nextLevel, dayKey, addDays,
    util: { esc, clamp, lerp, geo, rand, int, pick, shuffle, sample, mean, median } };
})();
