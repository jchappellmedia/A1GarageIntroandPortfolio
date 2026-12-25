/* Checks pausing, saving, backup, erasing and account sync. node test/shell.js (needs Playwright). Add part of a name to run one test, or 1/3 to run a third of them. */
const { chromium } = require('playwright'), path = require('path'), assert = require('assert'), fs = require('fs'), http = require('http');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((q, r) => { const f = path.join(__dirname, '..', path.normalize(q.url.split('?')[0])); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(r); });
let url;
const fakeClaude = seed => {                                         // stands in for claude.ai's page database
  const docs = window.__docs = new Map(Object.entries(seed));
  const doc = p => ({ get: async () => ({ exists: docs.has(p), data: () => docs.get(p), metadata: { fromCache: false } }), set: async v => { docs.set(p, JSON.parse(JSON.stringify(v))); }, delete: async () => { docs.delete(p); } });
  const db = { doc, collection: c => ({ get: async () => ({ metadata: { fromCache: false }, docs: [...docs].filter(([k]) => k.startsWith(c + '/')).map(([k, v]) => ({ id: k.split('/').pop(), data: () => Object.freeze({ ...v }) })) }) }) };
  window.claude = { use: async n => n === 'db' ? db : n === 'user' ? { id: async () => 'u1' } : null };
};
const S = (id, day, level) => ({ id, ex: 'lone-arrow', at: Date.parse(day + 'T12:00:00'), day, level, best: level, acc: .75, trials: 30, ms: 500 });
const bot = () => { let seen; setInterval(() => { const a = Brain.answer; if (!a || a === seen || performance.now() - a.at < 30) return; seen = a;
  [].concat(a.answer).filter(x => x != null).forEach((x, i) => setTimeout(() => typeof x === 'string' ? document.dispatchEvent(new KeyboardEvent('keydown', { key: x, bubbles: true })) : x.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })), i * 25)); }, 15); };
const tests = {
  async 'pause, resume and leave'(ctx) {
    const p = await ctx.newPage(); await p.goto(url + '#exercises'); await p.click('[data-play=lone-arrow]'); await p.waitForTimeout(450); await p.click('#begin');
    await p.waitForSelector('.stage svg'); await p.keyboard.press('Escape'); assert(await p.isVisible('.over')); await p.waitForTimeout(300);
    assert.equal(await p.locator('.stage svg').count() <= 1, true); await p.click('#resume'); await p.waitForTimeout(1300); assert(await p.locator('.stage svg path').count() > 0);
    await p.click('#pause'); await p.click('#quit'); assert(!await p.isVisible('#player')); assert.equal(await p.evaluate(() => Brain.store.sessions.length), 0); return p;
  },
  async 'local save, backup, erase, restore'(ctx) {
    const p = await ctx.newPage(); await p.goto(url); await p.evaluate(s => { Brain.store.add(s); Brain.store.set({ length: 'long' }); }, S('s-1', '2026-01-02', 5)); await p.reload();
    assert.deepEqual(await p.evaluate(() => [Brain.store.sessions.length, Brain.store.settings.length]), [1, 'long']);
    const backup = await p.evaluate(() => Brain.store.export()); await p.evaluate(() => location.hash = 'about'); await p.click('#reset'); assert.equal(await p.evaluate(() => Brain.store.sessions.length), 1); await p.click('#reset'); assert.equal(await p.evaluate(() => Brain.store.sessions.length), 0);
    await p.click('#back summary'); await p.fill('#paste', 'nonsense'); await p.click('#restore'); assert.match(await p.textContent('#note'), /not a Sixfold backup/);
    await p.fill('#paste', backup); await p.click('#restore'); assert.match(await p.textContent('#note'), /Restored 1 record\./); await p.reload(); assert.equal(await p.evaluate(() => Brain.store.sessions.length), 1); return p;
  },
  async 'hostile backup stays text'(ctx) {
    const p = await ctx.newPage(); await p.goto(url); await p.evaluate(s => Brain.store.import(JSON.stringify({ app: 'sixfold', sessions: [{ ...s, ex: '<img src=x onerror=window.bad=1>', day: '<b>' }, { junk: 1 }] })), S('s-1', '2026-01-02', 5));
    await p.evaluate(() => location.hash = 'progress'); await p.waitForTimeout(200); assert.equal(await p.evaluate(() => window.bad), undefined); assert.equal(await p.locator('main img').count(), 0); return p;
  },
  async 'account sync merges both ways'(ctx) {
    const p = await ctx.newPage(); await p.goto(url); await p.evaluate(s => Brain.store.add(s), S('s-local', '2026-01-03', 6));
    await p.addInitScript(fakeClaude, { 'data/users/u1/s-far': S('s-far', '2026-01-01', 4), 'data/users/u1/prefs': { daily: 80 } }); await p.reload(); await p.waitForFunction(() => Brain.store.where === 'account'); await p.waitForTimeout(100);
    assert.deepEqual(await p.evaluate(() => [Brain.store.sessions.map(s => s.id), Brain.store.settings.daily, __docs.has('data/users/u1/s-local')]), [['s-far', 's-local'], 80, true]);
    await p.evaluate(() => Brain.store.reset()); await p.waitForTimeout(100); assert.deepEqual(await p.evaluate(() => [...__docs.keys()]), ['data/users/u1/prefs']); return p;
  },
  async 'streak, freezes, quests and gems'(ctx) {
    const p = await ctx.newPage(); await p.goto(url);
    const r = await p.evaluate(() => { const { store, stats, game, dayKey, addDays } = Brain, t = dayKey(), at = n => { const [y, m, d] = addDays(t, n).split('-'); return new Date(y, m - 1, d, 0, 0, 1).getTime(); };
      const s = (n, ex = 'lone-arrow', acc = .8) => store.add({ id: 's' + n + ex, ex, at: at(n), day: addDays(t, n), level: 3, best: 3, acc, trials: 9, ms: 1 }); const put = (kind, n, i = 0) => store.import(JSON.stringify({ app: 'sixfold', sessions: [], events: [{ id: `e-${kind}-${n}-${i}`, kind, at: at(n), day: addDays(t, n), combo: 9 }] }));
      const out = {}; [0, -1, -2, -4, -5].forEach(n => s(n)); out.broken = stats.streak(); put('freeze', -4); out.saved = stats.streak(); out.held = stats.run().held; out.debt = game.gems(); out.poor = game.buyFreeze();
      put('lesson', 0, 1); put('lesson', 0, 2); out.day = game.day(); out.quest = game.quests()[0].done; for (let i = 3; i < 25; i++) put('lesson', -1, i); out.gems = game.gems(); out.rich = game.buyFreeze(); out.after = game.gems(); game.buyFreeze(); out.third = game.buyFreeze();
      put('lesson', -2, 90); put('lesson', -3, 91); const g0 = game.gems(); game.openChest(0); game.openChest(0); out.chest = game.gems() - g0; game.openChest(99); out.locked = game.chests().size; out.plan = stats.plan().map(e => e.skill); return out; });
    assert.equal(r.broken, 3); assert.equal(r.saved, 5); assert.equal(r.held, 0); assert.equal(r.poor, false); assert.deepEqual([r.day.lessons, r.day.xp, r.day.combo], [2, 46, 9]); assert(r.quest); assert(r.rich); assert.equal(r.gems - r.after, 50); assert.equal(r.third, false); assert.equal(r.chest, 20); assert.equal(r.locked, 1); assert.equal(r.plan.length, 5); assert(r.plan.includes('memory')); return p;
  },
  async 'one tap plays today’s lesson, then a bonus one'(ctx) {
    const p = await ctx.newPage(); await p.goto(url + '?test'); await p.evaluate(bot); await p.click('.node.now');
    for (let n = 1; n <= 2; n++) {
      for (let i = 0; i < 5; i++) await Promise.race([p.waitForSelector('#begin').then(async () => { if (await p.isVisible('#mute')) { await p.click('#mute'); await p.waitForSelector('#begin'); } await p.waitForTimeout(420); await p.click('#begin', { timeout: 1500 }).catch(() => {}); await p.waitForSelector('.table'); await p.waitForFunction(() => !document.querySelector('.table')); }), p.waitForTimeout(25000).then(() => { throw new Error('stuck in lesson ' + n); })]);
      await p.waitForSelector('.result'); while (!await p.isVisible('#more')) { await p.waitForTimeout(450); await p.click('#on'); }
      assert.deepEqual(await p.evaluate(() => [Brain.game.lessons(), Brain.store.sessions.length]), [n, n * 5]); await p.waitForTimeout(450); if (n < 2) await p.click('#more');
    }
    await p.click('.party [data-close]'); assert.match(await p.textContent('.past-days'), /1 day done/); assert.match(await p.textContent('.unit'), /Today is done/); assert.match(await p.textContent('.bubble'), /Tomorrow/); assert.equal(await p.evaluate(() => Brain.stats.streak()), 1); return p;
  },
  async 'two tabs keep each other’s progress'(ctx) {
    const a = await ctx.newPage(), b = await ctx.newPage(); await a.goto(url); await b.goto(url); await a.evaluate(s => Brain.store.add(s), S('s-a', '2026-01-02', 5)); await b.waitForTimeout(150); await b.evaluate(s => Brain.store.add(s), S('s-b', '2026-01-03', 5)); await a.reload();
    assert.deepEqual(await a.evaluate(() => Brain.store.sessions.map(s => s.id)), ['s-a', 's-b']);
  },
  async 'restoring after an erase survives another device'(ctx) {
    const p = await ctx.newPage(); await p.goto(url); const s = S('s-1', '2026-01-02', 5), then = Date.parse('2026-02-01');
    await p.evaluate(({ s, then }) => localStorage.setItem('sixfold.v1', JSON.stringify({ owner: 'u1', settings: { resetAt: then, resetSet: then }, sessions: [] })), { s, then });
    await p.addInitScript(fakeClaude, { 'data/users/u1/s-1': s, 'data/users/u1/prefs': { resetAt: s.at - 1, resetSet: then + 5 } }); await p.reload(); await p.waitForFunction(() => Brain.store.where === 'account'); await p.waitForTimeout(100);
    assert.deepEqual(await p.evaluate(() => [Brain.store.sessions.length, __docs.has('data/users/u1/s-1')]), [1, true]);
  },
  async 'calm by default, with memory and awareness in every lesson'(ctx) {
    const p = await ctx.newPage(); await p.clock.setFixedTime(new Date(2026, 5, 3, 14)); await p.goto(url); await p.evaluate(() => localStorage.setItem('sixfold.v1', '{}')); await p.reload();
    const r = await p.evaluate(() => ({ calm: Brain.calm(), night: Brain.night(), body: document.body.classList.contains('calm'), text: document.querySelector('main').innerText, plan: Brain.stats.plan().map(e => e.id), F: Brain.FOCUS, up: Brain.nextLevel(5, true, false), m: ['lone-arrow', 'rule-shift', 'turnabout'].map(i => Brain.byId(i).measure(15)).join() }));
    assert.deepEqual([r.calm, r.night, r.body, r.up], [true, false, true, 5.25]); assert(!/streak/i.test(r.text)); assert.equal(r.plan.length, 5); assert(r.F.memory.includes(r.plan[0]) && r.F.awareness.includes(r.plan[1])); assert(!/seconds each|seconds to answer|, \d+ seconds/.test(r.m), r.m);
  },
  async 'evening: breathing first, one exercise, then stop'(ctx) {
    const p = await ctx.newPage(); await p.clock.setFixedTime(new Date(2026, 5, 3, 23)); await p.goto(url + '?test'); await p.evaluate(() => { localStorage.setItem('sixfold.v1', '{}'); }); await p.reload(); await p.evaluate(bot);
    assert.match(await p.textContent('main'), /Winding down/); assert(await p.evaluate(() => document.documentElement.classList.contains('night'))); await p.click('[data-breathe]'); await p.waitForSelector('text=Nicely done', { timeout: 20000 }); await p.waitForTimeout(450); await p.click('#on'); assert.equal(await p.evaluate(() => Brain.game.day().breaths), 1);
    await p.click('[data-one]'); await p.waitForTimeout(450); await p.click('#begin'); await p.waitForSelector('text=enough for tonight', { timeout: 25000 }); assert(!await p.isVisible('#more')); await p.waitForTimeout(450); await p.click('.party .go'); assert(!await p.isVisible('#player')); await p.click('#awake'); assert(await p.isVisible('.trail'));
  },
  async 'a lesson for every day of 13 weeks'(ctx) {
    const p = await ctx.newPage(), start = new Date(2026, 1, 20, 10); await p.clock.setFixedTime(start); await p.goto(url); const seen = new Set(), skipped = new Set([3, 20, 21, 22, 60]); let n = 0;
    for (let d = 0; n < 92; d++) {                                     // crosses month ends and a clock change, with some days missed
      await p.clock.setFixedTime(new Date(2026, 1, 20 + d, 10)); if (skipped.has(d)) continue;
      const r = await p.evaluate(({ n, bonus }) => { const { store, stats, game, program } = Brain, at = game.today(), plan = stats.plan().map(e => e.id);
        const part = (ex, i) => store.add({ id: `s-${n}-${i}-${bonus}`, ex, at: Date.now(), day: Brain.dayKey(), level: 3, best: 3, acc: .8, trials: 9, ms: 1, lesson: true }); part(plan[0], 0); part(plan[1], 1);
        const left = stats.plan().map(e => e.id); plan.slice(2).forEach((e, i) => part(e, i + 2)); store.log('lesson', { combo: 1, id: 'e-l-' + n }); const after = game.today();
        if (bonus) part(stats.plan()[0].id, 9); return { at, plan, left, after, title: program.day(at.n).title, text: document.querySelector('.unit').innerText }; }, { n, bonus: n % 5 === 0 });
      assert.deepEqual([r.at.n, r.at.done, r.after.n, r.after.done], [n, false, n, true], 'day ' + d); assert.equal(new Set(r.plan).size, 5); assert.deepEqual(r.left, r.plan.slice(2)); assert.match(r.text, n === 0 ? /Today is done/ : /Today is done/); if (n < 91) seen.add(r.title); n++;
      if (n % 7 === 4) await p.evaluate(() => Brain.game.waiting().forEach(u => Brain.game.openChest(u)));
    }
    assert.equal(seen.size, 91); assert.deepEqual(await p.evaluate(() => [Brain.game.chests().size, Brain.program.day(91).name, Brain.game.badges().find(b => b.id === 'm3').done]), [13, 'Settling in, round 2', true]);
    await p.evaluate(() => location.hash = 'progress'); await p.waitForTimeout(100); assert.equal(await p.locator('.weeks details').count(), 13);
  },
  async 'a check-in measures, saves and comes back after four weeks'(ctx) {
    const p = await ctx.newPage(); await p.goto(url + '?test#progress'); await p.evaluate(bot); await p.click('main [data-check]'); await p.waitForTimeout(450); await p.click('#on');
    for (let i = 1; i <= 5; i++) { await p.waitForSelector(`.tag >> text=Part ${i} of 5`, { timeout: 25000 }); await p.waitForTimeout(450); await p.click('#on'); if (i === 1) { await p.keyboard.press('Escape'); await p.waitForSelector('text=interrupted'); assert(await p.isVisible('.stop')); await p.waitForTimeout(450); await p.click('#on'); } }
    await p.waitForSelector('text=starting point'); const r = await p.evaluate(() => { const { store, game, dayKey, addDays } = Brain, c = game.checks()[0], out = { c, due: game.checkDue(), left: game.checkIn() }; store.import(JSON.stringify({ app: 'sixfold', sessions: [], events: [{ ...c, id: 'e-check-old', at: c.at - 40 * 864e5, day: addDays(dayKey(), -40) }, { id: 'e-check-bad', kind: 'check', at: c.at, day: c.day }] })); out.n = game.checks().length; return out; });
    assert.equal(r.c.words, 12); assert.equal(r.c.span, 16); assert.equal(r.c.slips, 6); assert(r.c.speed > 10); assert.deepEqual([r.due, r.left, r.n], [false, 28, 2]);
    await p.waitForTimeout(450); await p.click('.party [data-close]'); assert.equal(await p.locator('.road [data-check]').count(), 0); await p.evaluate(() => location.hash = 'progress'); await p.waitForTimeout(100); assert.match(await p.textContent('.checks'), /Same/);
  },
  async 'more stretch rounds as the program goes on, and they never move the level'(ctx) {
    const p = await ctx.newPage(); await p.goto(url + '?test'); await p.evaluate(bot);
    const r = await p.evaluate(async () => { const { store, game, run, nextLevel, dayKey, addDays, byId } = Brain, out = []; store.add({ id: 's-1', ex: 'next-shape', at: Date.now() - 9e9, day: '2026-01-01', level: 8, best: 8, acc: .8, trials: 9, ms: 1, next: 8 }); let n = 0;
      for (const want of [0, 7, 28, 63]) { while (n < want) { n++; store.import(JSON.stringify({ app: 'sixfold', sessions: [], events: [{ id: 'e-l-' + n, kind: 'lesson', at: Date.now() - n * 864e5, day: addDays(dayKey(), -n), combo: 1 }] })); }
        const st = document.createElement('div'); document.body.append(st); const seen = []; await run(byId('next-shape'), st, { progress: x => seen.push(x.stretch ? 1 : 0), feedback: async () => {} }, { ms: 80000 }).done; st.remove(); out.push([want, seen.filter(Boolean).length, +(nextLevel(5, true, false) - 5).toFixed(2)]); }
      return out; });
    assert.deepEqual(r, [[0, 0, 0.4], [7, 1, 0.4], [28, 2, 0.4], [63, 3, 0.4]]);
  },
  async 'a lesson that runs past midnight counts for the day it began'(ctx) {
    const p = await ctx.newPage(); await p.clock.setFixedTime(new Date(2026, 5, 3, 23, 55)); await p.goto(url + '?test'); await p.evaluate(() => localStorage.setItem('sixfold.v1', '{"settings":{"evening":0}}')); await p.reload(); await p.evaluate(bot); await p.click('.unit .go');
    for (let i = 1; i <= 5; i++) { await p.waitForSelector(`.intro >> text=Exercise ${i} of 5`, { timeout: 15000 }); if (i === 4) await p.clock.setFixedTime(new Date(2026, 5, 4, 0, 2)); if (await p.isVisible('#mute')) { await p.click('#mute'); await p.waitForSelector('#begin'); } await p.waitForTimeout(450); await p.click('#begin'); }
    await p.waitForSelector('.result', { timeout: 15000 }); await p.clock.setFixedTime(new Date(2026, 5, 4, 9)); await p.reload();
    assert.deepEqual(await p.evaluate(() => [Brain.game.today(), Brain.game.parts().length, new Set(Brain.store.sessions.map(s => s.ex)).size]), [{ n: 1, done: false, total: 1 }, 0, 5]); assert.doesNotMatch(await p.textContent('.unit'), /Today is done/);
  },
  async 'another device’s lesson and the newest settings arrive when the page is shown again'(ctx) {
    const p = await ctx.newPage(); await p.clock.setFixedTime(new Date(2026, 5, 3, 10)); await p.goto(url); await p.evaluate(() => localStorage.setItem('sixfold.v1', JSON.stringify({ owner: 'u1', settings: { calm: false, times: { calm: Date.now() - 1000 } }, sessions: [] })));
    await p.addInitScript(fakeClaude, { 'data/users/u1/prefs': { calm: true, daily: 80 } }); await p.reload(); await p.waitForFunction(() => Brain.store.where === 'account'); assert.equal(await p.evaluate(() => Brain.store.settings.calm), false);
    await p.evaluate(() => { const at = Date.now(); __docs.set('data/users/u1/e-lesson-9', { id: 'e-lesson-9', kind: 'lesson', at, day: Brain.dayKey(), combo: 1 }); }); await p.clock.setFixedTime(new Date(2026, 5, 3, 11));
    await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.waitForFunction(() => Brain.game.today().done); assert.match(await p.textContent('.unit'), /Today is done/);
  },
  async 'a page left open cannot undo an erase or settings made elsewhere, and a lesson waits for the account'(ctx) {
    const p = await ctx.newPage(); await p.goto(url + '?test'); await p.addInitScript(fakeClaude, { 'data/users/u1/s-1': S('s-1', '2026-01-02', 5), 'data/users/u1/prefs': { calm: true } }); await p.reload(); await p.waitForFunction(() => Brain.store.sessions.length === 1);
    await p.evaluate(() => { const t = Date.now(); __docs.delete('data/users/u1/s-1'); __docs.set('data/users/u1/prefs', { calm: false, length: 'long', resetAt: t, resetSet: t, times: { calm: t, length: t } }); Brain.store.set({ sound: false }); }); await p.waitForTimeout(100);
    assert.deepEqual(await p.evaluate(() => { const o = __docs.get('data/users/u1/prefs'), s = Brain.store; return [o.calm, o.length, o.sound, o.resetAt > 0, s.settings.calm, s.sessions.length]; }), [false, 'long', false, true, false, 0]);
    await p.evaluate(() => Brain.connect()); assert(!await p.evaluate(() => __docs.has('data/users/u1/s-1')));
    await p.evaluate(async () => { const at = Date.now(); Brain.stats.plan().slice(0, 3).forEach((e, i) => __docs.set('data/users/u1/s-far' + i, { id: 's-far' + i, ex: e.id, at: at + i, day: Brain.dayKey(), level: 3, best: 3, acc: 1, trials: 5, ms: 1, lesson: true })); Brain.connect(); document.querySelector('.unit .go').click(); });
    await p.waitForSelector('.intro >> text=Exercise 4 of 5');
  },
  async 'a fast clock elsewhere, or an erase not seen yet, cannot swallow a restore'(ctx) {
    const p = await ctx.newPage(); await p.goto(url); await p.addInitScript(fakeClaude, { 'data/users/u1/prefs': { daily: 80, resetAt: Date.now() + 36e5, resetSet: Date.now() + 36e5, times: { daily: Date.now() + 36e5 } } }); await p.reload(); await p.waitForFunction(() => Brain.store.where === 'account'); await p.waitForTimeout(100);
    assert(await p.evaluate(() => __docs.get('data/users/u1/prefs').resetSet <= Date.now()));
    const backup = JSON.stringify({ app: 'sixfold', sessions: [S('s-old', '2026-01-02', 5)] }), restore = async () => { await p.evaluate(() => location.hash = 'about'); await p.click('#back summary'); await p.fill('#paste', backup); await p.click('#restore'); await p.waitForFunction(() => /Restored 1/.test(document.querySelector('#note').textContent)); await p.waitForTimeout(150); return p.evaluate(() => Brain.store.sessions.map(s => s.id)); };
    await p.evaluate(() => { const f = Date.now() + 36e5; __docs.set('data/users/u1/prefs', { ...__docs.get('data/users/u1/prefs'), resetAt: f, resetSet: f, times: { daily: f } }); Brain.store.set({ daily: 40 }); }); await p.waitForTimeout(100); assert.equal(await p.evaluate(() => Brain.store.settings.daily), 40);
    assert.deepEqual(await restore(), ['s-old']);
    await p.reload(); await p.waitForFunction(() => Brain.store.where === 'account'); await p.waitForTimeout(100); await p.evaluate(() => { const t = Date.now(); [...__docs.keys()].filter(k => /s-/.test(k)).forEach(k => __docs.delete(k)); __docs.set('data/users/u1/prefs', { daily: 40, resetAt: t, resetSet: t, times: {} }); });
    assert.deepEqual(await restore(), ['s-old']);
  },
  async 'settings changed in the earlier version keep their place'(ctx) {
    const p = await ctx.newPage(); await p.goto(url); await p.evaluate(() => localStorage.setItem('sixfold.v1', JSON.stringify({ owner: 'u1', settings: { calm: false, daily: 80, setAt: Date.now() - 1e5 }, sessions: [] })));
    await p.addInitScript(fakeClaude, { 'data/users/u1/prefs': { calm: true, daily: 20, setAt: Date.now() - 9e5 } }); await p.reload(); await p.waitForFunction(() => Brain.store.where === 'account'); assert.deepEqual(await p.evaluate(() => [Brain.store.settings.calm, Brain.store.settings.daily]), [false, 80]);
  },
  async 'the sound test finds a way that works, or leaves sound out'(ctx) {
    const p = await ctx.newPage(); await p.addInitScript(() => { window.__type = []; Object.defineProperty(navigator, 'audioSession', { value: { set type(v) { __type.push(v); } } }); window.__src = []; const play = Audio.prototype.play; Audio.prototype.play = function () { __src.push(this); return play.call(this); };
      window.__live = 0; const mk = AudioContext.prototype.createOscillator; AudioContext.prototype.createOscillator = function () { __live++; return mk.call(this); }; });
    await p.goto(url + '#about'); await p.click('nav a'); assert.equal(await p.evaluate(() => __src.length), 0); await p.click('nav a[href="#about"]');      // no file plays, so music goes on, until it is needed
    await p.click('[data-hear]'); const tone = await p.evaluate(async () => { const buf = await new OfflineAudioContext(1, 44100, 44100).decodeAudioData(await (await fetch(__src[0].src)).arrayBuffer()), d = buf.getChannelData(0), hz = (a, b) => { let n = 0; for (let i = a * 44100 | 0; i < b * 44100; i++) if (d[i - 1] < 0 && d[i] >= 0) n++; return n / (b - a); }, peak = d.reduce((m, x) => Math.max(m, Math.abs(x)), 0); return { up: hz(.5, .62) > hz(.1, .22) * 1.4, down: hz(1.4, 1.52) < hz(1.0, 1.12) / 1.4, peak, long: buf.duration }; });
    assert(tone.up && tone.down && tone.peak > .6 && tone.peak < .97 && tone.long > 1.5, JSON.stringify(tone));
    await p.click('[data-hear=yes]', { timeout: 6000 }); assert.equal(await p.evaluate(() => localStorage.getItem('sixfold.sound')), 'file'); assert.equal(await p.evaluate(() => __type.at(-1)), 'auto');
    const live = await p.evaluate(() => __live); await p.click('[data-hear]'); await p.click('[data-hear=no]', { timeout: 6000 }); await p.click('[data-hear=no]', { timeout: 6000 }); assert(await p.evaluate(n => __live > n, live)); assert.match(await p.textContent('.hear'), /not getting through[\s\S]*Details: live running/);
    await p.click('[data-hear=skip]'); assert.deepEqual(await p.evaluate(() => { const { store, stats, dayKey, addDays } = Brain, bad = []; for (let d = 0; d < 40; d++) { store.log('lesson', { combo: 1, day: addDays(dayKey(), -90 + d) }); const l = stats.plan(); if (l.some(e => e.audio) || new Set(l).size < 5) bad.push(d); } return [store.settings.listen, bad]; }), [false, []]); assert(!await p.isChecked('#listen'));
  },
  async 'tones play as files in the exercise, and live if files are refused'(ctx) {
    for (const refuse of [false, true]) { const p = await ctx.newPage(); await p.addInitScript(refuse => { window.__files = 0; window.__live = 0; const play = Audio.prototype.play; Audio.prototype.play = function () { __files++; return refuse ? Promise.reject(new DOMException('no', 'NotAllowedError')) : play.call(this); }; const mk = AudioContext.prototype.createOscillator; AudioContext.prototype.createOscillator = function () { __live++; return mk.call(this); }; }, refuse);
      await p.goto(url + '#exercises'); await p.evaluate(() => Brain.store.set({ sound: false })); await p.click('[data-play=sound-sweep]'); await p.waitForTimeout(450); await p.click('#begin'); await p.waitForSelector('.stage .choice', { timeout: 8000 });
      const [files, live] = await p.evaluate(() => [__files, __live]); assert(files >= 2, 'files ' + files); assert.equal(live, refuse ? 2 : 0); await p.close(); }
  },
  async 'missed rounds come back until every one is right'(ctx) {
    const p = await ctx.newPage(); await p.goto(url + '?test'); await p.evaluate(() => { window.__rounds = []; const run = Brain.run; Brain.run = (ex, stage, on, o) => { if (o.redo) { __rounds.push([ex.id, ...o.redo]); window.__saved ??= Brain.game.lessons(); } return run(ex, stage, on, o); };
      Brain.stats.plan().slice(0, 4).forEach((e, i) => Brain.store.add({ id: 's-' + i, ex: e.id, at: Date.now() - 5000 + i, day: Brain.dayKey(), level: 6, best: 6, acc: .8, trials: 9, ms: 1, next: 6, lesson: true, ...(i < 2 && { miss: i ? [6] : [5, 6] }) }));
      const twist = Brain.exercises.map(e => [e, e.trial]); let left = 3; twist.forEach(([e, t]) => { e.trial = async ctx => { const r = await t(ctx); return window.__saved !== undefined && left-- > 0 ? { ...r, correct: false } : r; }; }); });      // the first three second tries go wrong
    await p.evaluate(bot); await p.click('.unit .go'); await p.evaluate(() => { window.__tags = []; setInterval(() => { const b = document.querySelector('.intro #begin'), t = document.querySelector('.intro .tag'); if (b && !b.dataset.hit) { b.dataset.hit = 1; __tags.push(t.textContent); setTimeout(() => b.click(), 450); } }, 30); });
    await p.waitForSelector('.result', { timeout: 40000 }); const r = await p.evaluate(() => ({ rounds: __rounds, saved: __saved, tags: __tags, ex: Brain.store.sessions.slice(0, 2).map(s => s.ex), next: Brain.stats.startLevel(Brain.store.sessions[0].ex), n: Brain.store.sessions.length, text: document.querySelector('.result').textContent }));
    assert.equal(r.saved, 1); assert.deepEqual(r.rounds, [[r.ex[0], 5, 6], [r.ex[1], 6], [r.ex[0], 5, 6], [r.ex[1], 6]]); assert.match(r.tags[1], /3 rounds left to fix/); assert.equal(r.next, 6); assert.equal(r.n, 5); assert.match(r.text, /You fixed all 3 you missed/);
  },
  async 'second tries can be left, skipped when they need sound, and ease off'(ctx) {
    const p = await ctx.newPage(); const seed = async miss => { await p.goto(url + '?test'); await p.evaluate(miss => { Brain.store.reset(); const ids = ['sound-sweep', 'next-shape', 'turnabout', 'path-back']; const plan = Brain.stats.plan; Brain.stats.plan = () => [Brain.byId('read-look')]; ids.forEach((id, i) => Brain.store.add({ id: 's-' + i, ex: id, at: Date.now() + i / 10, day: Brain.dayKey(), level: 6, best: 6, acc: .8, trials: 9, ms: 1, next: 6, lesson: true, ...(miss[id] && { miss: miss[id] }) })); }, miss); await p.evaluate(bot); await p.click('.unit .go'); await p.waitForTimeout(450); await p.click('#begin'); };
    await seed({ 'sound-sweep': [4], 'next-shape': [6] }); await p.waitForSelector('#mute'); await p.evaluate(() => { window.__lv = []; const run = Brain.run; Brain.run = (ex, st, on, o) => { __lv.push(...o.redo); return run(ex, st, on, o); }; const e = Brain.byId('next-shape'), t = e.trial; let bad = 3; e.trial = async c => ({ ...await t(c), ...(bad-- > 0 && { correct: false }) }); }); await p.waitForTimeout(450); await p.click('#mute'); await p.waitForTimeout(450); await p.click('#begin');
    await p.waitForSelector('.result'); assert.deepEqual(await p.evaluate(() => __lv), [6, 6, 5, 3]); assert.match(await p.textContent('.result'), /You fixed the one you missed/);
    await seed({ 'next-shape': [6, 6] }); await p.waitForSelector('text=fix the ones'); await p.waitForTimeout(450); await p.click('.x'); assert.deepEqual(await p.evaluate(() => [Brain.game.lessons(), Brain.game.today().done, Brain.store.sessions.length]), [1, true, 5]);
  },
  async 'an unopened chest never hides today, and a finished week folds away'(ctx) {
    const p = await ctx.newPage(); await p.goto(url); const seed = n => p.evaluate(n => { Brain.store.reset(); Brain.store.import(JSON.stringify({ app: 'sixfold', sessions: [], events: Array.from({ length: n }, (_, i) => ({ id: `e-l-${n}-${i}`, kind: 'lesson', at: Date.now() - (n - 1 - i) * 864e5, day: Brain.addDays(Brain.dayKey(), i - n + 1), combo: 1 })) })); }, n);
    await seed(6); assert.match(await p.textContent('.past-days'), /6 days/); assert.match(await p.textContent('.owed'), /this week’s chest/); await p.click('.owed'); await p.waitForSelector('.party'); await p.reload();
    await seed(7); assert.match(await p.textContent('.past-days'), /7 days/); assert.equal(await p.locator('.trail').count(), 0);
  },
  async 'declining sound never repeats an exercise, and practice alone shows no gain'(ctx) {
    const p = await ctx.newPage(); await p.goto(url);
    const r = await p.evaluate(() => { const { store, stats, exercises, byId, dayKey, addDays, nextLevel, util } = Brain, bad = []; let asked = 0;
      for (const focus of [true, false]) for (let d = 0; d < 91; d++) { store.reset(); store.set({ focus }); store.import(JSON.stringify({ app: 'sixfold', sessions: [], events: Array.from({ length: d }, (_, i) => ({ id: 'e-l-' + i, kind: 'lesson', at: Date.now() - (d - i) * 864e5, day: addDays(dayKey(), i - d), combo: 1 })) }));
        const used = []; while (used.length < 5) { const left = stats.plan(); let ex = left[0]; if (ex.audio) { asked++; ex = stats.instead(ex, [...used, ...left.map(e => e.id)]); } used.push(ex.id); store.add({ id: `s-${d}-${used.length}`, ex: ex.id, at: Date.now() + used.length / 10, day: dayKey(), level: 3, best: 3, acc: 1, trials: 5, ms: 1, lesson: true }); }
        if (new Set(used).size < 5 || used.some(id => byId(id).audio)) bad.push([focus, d, used]); }
      store.reset(); const now = Date.now() - 1e9, all = []; let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;      // a player whose ability never changes
      exercises.forEach((e, k) => { let level = 1, climb = true; const able = 4 + k; for (let i = 0; i < 33; i++) { const ls = []; for (let t = 0; t < 12; t++) { ls.push(level); const ok = rnd() < .25 + .75 / (1 + Math.exp((level - able) * 1.2)); if (!ok) climb = false; level = nextLevel(level, ok, climb); } all.push({ id: `s-x${k}-${i}`, ex: e.id, at: now + i, day: '2026-01-01', level: util.mean(ls.slice(6)), best: 1, acc: .8, trials: 12, ms: 1, next: level }); } });
      store.import(JSON.stringify({ app: 'sixfold', sessions: all })); return { asked, bad, gain: stats.gains() }; });
    assert(r.asked > 20); assert.deepEqual(r.bad, []); assert.equal(r.gain.n, 14); assert(Math.abs(r.gain.by) < 0.6, 'gain ' + r.gain.by); console.log('     fixed player:', r.gain.by.toFixed(2), 'levels');
  },
  async 'calm breaks count, and typed words are never stored'(ctx) {
    const p = await ctx.newPage({ viewport: { width: 360, height: 640 } }); await p.goto(url + '?test');
    assert(await p.evaluate(() => Brain.mind.THOUGHTS.every(t => t.length === 5 && new Set(t).size === 5)));
    await p.click('[data-calm]'); await p.waitForTimeout(450); await p.click('[data-talk]');
    for (let i = 0; i < 3; i++) { await p.waitForTimeout(450); assert.match(await p.textContent('.tag'), new RegExp(i + 1 + ' of 3')); await p.click('.choice'); assert.equal(await p.locator('.choice.right').count(), 1); await p.waitForTimeout(450); await p.click('#on'); }
    await p.fill('#mine', 'zebra-secret'); await p.waitForTimeout(450); await p.click('#on'); await p.waitForSelector('text=Nicely done');
    assert.equal(await p.evaluate(() => Brain.game.day().breaths), 1); assert(!(await p.evaluate(() => JSON.stringify(localStorage))).includes('zebra-secret'));
    await p.reload(); await p.click('[data-calm]'); await p.waitForTimeout(450); await p.click('[data-well]'); for (let i = 0; i < 3; i++) { await p.waitForTimeout(450); await p.fill('#mine', 'zebra-secret'); await p.click('#on'); }
    await p.waitForSelector('text=Three good things'); assert.equal(await p.evaluate(() => Brain.game.day().breaths), 2); assert(!(await p.evaluate(() => JSON.stringify(localStorage))).includes('zebra-secret'));
  },
  async 'calm mode: two screens after a lesson, and nothing about streaks'(ctx) {
    const p = await ctx.newPage(); await p.goto(url); await p.evaluate(() => localStorage.setItem('sixfold.v1', JSON.stringify({ settings: { evening: 0 } }))); await p.goto(url + '?test'); await p.evaluate(bot); let text = ''; const keep = async () => text += await p.textContent('#player');
    assert.equal(await p.locator('.stats').count(), 0); await p.click('.unit .go');
    for (let i = 1; i <= 5; i++) { await p.waitForSelector(`.intro >> text=Exercise ${i} of 5`, { timeout: 20000 }); if (await p.isVisible('#mute')) { await p.waitForTimeout(420); await p.click('#mute'); } await p.waitForTimeout(420); await p.click('#begin'); }
    await p.waitForSelector('.result', { timeout: 20000 }); await keep(); await p.waitForTimeout(450); await p.click('#on'); await p.waitForSelector('text=A good place to stop'); await keep(); await p.waitForTimeout(450); await p.click('.party .go');
    text += await p.textContent('main'); assert.equal(await p.locator('.unit .go').count(), 0); assert.match(await p.textContent('.unit'), /Bonus lesson/); await p.evaluate(() => location.hash = 'progress'); await p.waitForTimeout(100); text += await p.textContent('main'); assert(!/streak|in a row/i.test(text.replace('Get 10 right in a row', '').replace('Get 20 right in a row', '')), text.match(/.{30}(streak|in a row).{10}/i)?.[0]);
  },
  async 'a breathing break stopped early says nothing and counts nothing'(ctx) {
    const p = await ctx.newPage(); await p.goto(url + '?test'); await p.click('[data-calm]'); await p.waitForTimeout(450); await p.click('[data-breathe]'); await p.click('[data-min="5"]'); await p.click('#stop'); assert(!await p.isVisible('#player')); assert.equal(await p.evaluate(() => Brain.stats.days().size), 0);
  },
  async 'sounds and vibration follow the settings'(ctx) {
    const p = await ctx.newPage(); await p.addInitScript(() => { window.__v = []; Object.defineProperty(navigator, 'vibrate', { value: x => { __v.push(x); return true; } }); }); await p.goto(url);
    const r = await p.evaluate(() => { const out = {}, go = n => { __v.length = 0; Brain.fx(n, 3); return __v.length; }; let bells = 0; Brain.audio.bell = () => bells++; const snd = n => { bells = 0; go(n); return bells; };
      out.on = [go('right'), snd('right'), snd('chest')]; Brain.store.set({ haptics: false }); out.noBuzz = [go('right'), snd('right')]; Brain.store.set({ haptics: true, sound: false }); out.quiet = [go('right'), snd('right')]; return out; });
    assert.deepEqual(r, { on: [1, 2, 8], noBuzz: [0, 2], quiet: [1, 0] });
  },
  async 'leaving a lesson keeps finished exercises only'(ctx) {
    const p = await ctx.newPage(); await p.goto(url + '?test'); await p.evaluate(bot); await p.click('.unit .go'); await p.waitForTimeout(450); await p.click('#begin'); await p.waitForSelector('.intro >> text=Exercise 2 of 5', { timeout: 20000 }); await p.waitForTimeout(450); await p.click('#begin'); await p.waitForSelector('.table'); await p.keyboard.press('Escape'); await p.click('#quit');
    assert.deepEqual(await p.evaluate(() => [Brain.game.lessons(), Brain.store.sessions.length]), [0, 1]); await p.waitForTimeout(500); assert(!await p.isVisible('#player')); assert.match(await p.textContent('.unit'), /1 of 5 done/);
    await p.click('.unit .go'); assert.match(await p.textContent('.intro'), /Exercise 2 of 5/); return p;
  },
};
(async () => {
  await new Promise(r => server.listen(0, r)); url = `http://localhost:${server.address().port}/index.html`;
  const b = await chromium.launch(); let bad = 0;
  const only = process.argv[2], [, part, of] = /^(\d)\/(\d)$/.exec(only) || [], jobs = Object.entries(tests).filter(([n], i) => !only || (of ? i % of === part - 1 : n.includes(only))); const work = async () => { while (jobs.length) { const [n, f] = jobs.shift(); const c = await b.newContext(); await c.addInitScript(() => { if (location.protocol === 'http:' && !localStorage.getItem('sixfold.v1')) localStorage.setItem('sixfold.v1', JSON.stringify({ settings: { calm: false, evening: 0 } })); }); const errs = []; c.on('weberror', e => errs.push(e.error().message)); await c.route(/^https/, r => r.abort());
    try { await f(c); assert.deepEqual(errs, []); console.log('ok  ', n); } catch (e) { bad++; console.log('FAIL', n, e.message.split('\n').slice(0, 6).join(' ')); } await c.close(); } }; await Promise.all([work(), work(), work(), work()]);
  await b.close(); process.exit(bad ? 1 : 0);
})();
