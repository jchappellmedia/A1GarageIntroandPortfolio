/* Checks pausing, saving, backup, erasing and account sync. node test/shell.js (needs Playwright) */
const { chromium } = require('playwright'), path = require('path'), assert = require('assert'), fs = require('fs'), http = require('http');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((q, r) => { const f = path.join(__dirname, '..', path.normalize(q.url.split('?')[0])); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(r); });
let url;
const fakeClaude = seed => {                                         // stands in for claude.ai's page database
  const docs = window.__docs = new Map(Object.entries(seed));
  const doc = p => ({ set: async v => { docs.set(p, JSON.parse(JSON.stringify(v))); }, delete: async () => { docs.delete(p); } });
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
    await p.fill('#paste', 'nonsense'); await p.click('#restore'); assert.match(await p.textContent('#note'), /not a Sixfold backup/);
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
    await p.click('.party [data-close]'); assert.equal(await p.locator('.node.past').count(), 1); assert.match(await p.textContent('.unit'), /Today is done/); assert.match(await p.textContent('.bubble'), /Tomorrow/); assert.equal(await p.evaluate(() => Brain.stats.streak()), 1); return p;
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
    assert.deepEqual([r.calm, r.night, r.body, r.up], [true, false, true, 5.2]); assert(!/streak/i.test(r.text)); assert.equal(r.plan.length, 5); assert(r.F.memory.includes(r.plan[0]) && r.F.awareness.includes(r.plan[1])); assert(!/seconds each|seconds to answer|, \d+ seconds/.test(r.m), r.m);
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
    const p = await ctx.newPage(); await p.goto(url + '?test'); await p.evaluate(bot); await p.click('.road [data-check]'); await p.waitForTimeout(450); await p.click('#on');
    for (let i = 1; i <= 5; i++) { await p.waitForSelector(`.tag >> text=Part ${i} of 5`, { timeout: 25000 }); await p.waitForTimeout(450); await p.click('#on'); if (i === 1) { await p.keyboard.press('Escape'); await p.waitForSelector('text=interrupted'); await p.waitForTimeout(450); await p.click('#on'); } }
    await p.waitForSelector('text=starting point'); const r = await p.evaluate(() => { const { store, game, dayKey, addDays } = Brain, c = game.checks()[0], out = { c, due: game.checkDue(), left: game.checkIn() }; store.import(JSON.stringify({ app: 'sixfold', sessions: [], events: [{ ...c, id: 'e-check-old', at: c.at - 40 * 864e5, day: addDays(dayKey(), -40) }, { id: 'e-check-bad', kind: 'check', at: c.at, day: c.day }] })); out.n = game.checks().length; return out; });
    assert.equal(r.c.words, 12); assert.equal(r.c.span, 16); assert.equal(r.c.slips, 6); assert(r.c.speed > 10); assert.deepEqual([r.due, r.left, r.n], [false, 28, 2]);
    await p.waitForTimeout(450); await p.click('.party [data-close]'); assert.equal(await p.locator('.road [data-check]').count(), 0); await p.evaluate(() => location.hash = 'progress'); await p.waitForTimeout(100); assert.match(await p.textContent('.checks'), /Same/);
  },
  async 'rounds get harder as the program goes on'(ctx) {
    const p = await ctx.newPage(); await p.goto(url + '?test'); await p.evaluate(bot);
    const r = await p.evaluate(async () => { const { store, game, run, nextLevel, dayKey, addDays, byId } = Brain, out = []; store.add({ id: 's-1', ex: 'next-shape', at: Date.now() - 9e9, day: '2026-01-01', level: 8, best: 8, acc: .8, trials: 9, ms: 1, next: 8 }); let n = 0;
      for (const want of [0, 7, 28, 63]) { while (n < want) { n++; store.import(JSON.stringify({ app: 'sixfold', sessions: [], events: [{ id: 'e-l-' + n, kind: 'lesson', at: Date.now() - n * 864e5, day: addDays(dayKey(), -n), combo: 1 }] })); }
        const st = document.createElement('div'); document.body.append(st); const seen = []; await run(byId('next-shape'), st, { progress: x => seen.push(x.stretch ? 1 : 0), feedback: async () => {} }, { ms: 80000 }).done; st.remove(); out.push([want, seen.filter(Boolean).length, +(nextLevel(5, true, false) - 5).toFixed(2)]); }
      return out; });
    assert.deepEqual(r, [[0, 0, 0.33], [7, 1, 0.33], [28, 2, 0.4], [63, 3, 0.5]]);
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
  const only = process.argv[2], jobs = Object.entries(tests).filter(([n]) => !only || n.includes(only)); const work = async () => { while (jobs.length) { const [n, f] = jobs.shift(); const c = await b.newContext(); await c.addInitScript(() => { if (location.protocol === 'http:' && !localStorage.getItem('sixfold.v1')) localStorage.setItem('sixfold.v1', JSON.stringify({ settings: { calm: false, evening: 0 } })); }); const errs = []; c.on('weberror', e => errs.push(e.error().message)); await c.route(/^https/, r => r.abort());
    try { await f(c); assert.deepEqual(errs, []); console.log('ok  ', n); } catch (e) { bad++; console.log('FAIL', n, e.message.split('\n').slice(0, 6).join(' ')); } await c.close(); } }; await Promise.all([work(), work(), work(), work()]);
  await b.close(); process.exit(bad ? 1 : 0);
})();
