/* Checks pausing, saving, backup, erasing and account sync. node test/shell.js (needs Playwright) */
const { chromium } = require('playwright'), path = require('path'), assert = require('assert');
const url = 'file://' + path.join(__dirname, '..', 'index.html');
const fakeClaude = seed => {                                         // stands in for claude.ai's page database
  const docs = window.__docs = new Map(Object.entries(seed));
  const doc = p => ({ set: async v => { docs.set(p, JSON.parse(JSON.stringify(v))); }, delete: async () => { docs.delete(p); } });
  const db = { doc, collection: c => ({ get: async () => ({ metadata: { fromCache: false }, docs: [...docs].filter(([k]) => k.startsWith(c + '/')).map(([k, v]) => ({ id: k.split('/').pop(), data: () => Object.freeze({ ...v }) })) }) }) };
  window.claude = { use: async n => n === 'db' ? db : n === 'user' ? { id: async () => 'u1' } : null };
};
const S = (id, day, level) => ({ id, ex: 'lone-arrow', at: Date.parse(day + 'T12:00:00'), day, level, best: level, acc: .75, trials: 30, ms: 500 });
const tests = {
  async 'pause, resume and leave'(ctx) {
    const p = await ctx.newPage(); await p.goto(url + '#exercises'); await p.click('[data-play=lone-arrow]'); await p.click('#begin');
    await p.waitForSelector('.stage svg'); await p.keyboard.press('Escape'); assert(await p.isVisible('.over')); await p.waitForTimeout(300);
    assert.equal(await p.locator('.stage svg').count() <= 1, true); await p.click('#resume'); await p.waitForTimeout(1300); assert(await p.locator('.stage svg path').count() > 0);
    await p.click('#pause'); await p.click('#quit'); assert(!await p.isVisible('#player')); assert.equal(await p.evaluate(() => Brain.store.sessions.length), 0); return p;
  },
  async 'local save, backup, erase, restore'(ctx) {
    const p = await ctx.newPage(); await p.goto(url); await p.evaluate(s => { Brain.store.add(s); Brain.store.set({ length: 'long' }); }, S('s-1', '2026-01-02', 5)); await p.reload();
    assert.deepEqual(await p.evaluate(() => [Brain.store.sessions.length, Brain.store.settings.length]), [1, 'long']);
    const backup = await p.evaluate(() => Brain.store.export()); await p.evaluate(() => location.hash = 'about'); await p.click('#reset'); assert.equal(await p.evaluate(() => Brain.store.sessions.length), 1); await p.click('#reset'); assert.equal(await p.evaluate(() => Brain.store.sessions.length), 0);
    await p.fill('#paste', 'nonsense'); await p.click('#restore'); assert.match(await p.textContent('#note'), /not a Sixfold backup/);
    await p.fill('#paste', backup); await p.click('#restore'); assert.match(await p.textContent('#note'), /Restored 1 session\./); await p.reload(); assert.equal(await p.evaluate(() => Brain.store.sessions.length), 1); return p;
  },
  async 'hostile backup stays text'(ctx) {
    const p = await ctx.newPage(); await p.goto(url); await p.evaluate(s => Brain.store.import(JSON.stringify({ app: 'sixfold', sessions: [{ ...s, ex: '<img src=x onerror=window.bad=1>', day: '<b>' }, { junk: 1 }] })), S('s-1', '2026-01-02', 5));
    await p.evaluate(() => location.hash = 'progress'); await p.waitForTimeout(200); assert.equal(await p.evaluate(() => window.bad), undefined); assert.equal(await p.locator('main img').count(), 0); return p;
  },
  async 'account sync merges both ways'(ctx) {
    const p = await ctx.newPage(); await p.goto(url); await p.evaluate(s => Brain.store.add(s), S('s-local', '2026-01-03', 6));
    await p.addInitScript(fakeClaude, { 'data/users/u1/s-far': S('s-far', '2026-01-01', 4), 'data/users/u1/prefs': { goal: 6 } }); await p.reload(); await p.waitForFunction(() => Brain.store.where === 'account'); await p.waitForTimeout(100);
    assert.deepEqual(await p.evaluate(() => [Brain.store.sessions.map(s => s.id), Brain.store.settings.goal, __docs.has('data/users/u1/s-local')]), [['s-far', 's-local'], 6, true]);
    await p.evaluate(() => Brain.store.reset()); await p.waitForTimeout(100); assert.deepEqual(await p.evaluate(() => [...__docs.keys()]), ['data/users/u1/prefs']); return p;
  },
  async 'streak and daily set'(ctx) {
    const p = await ctx.newPage(); await p.goto(url);
    const r = await p.evaluate(() => { const { store, stats, dayKey, addDays } = Brain, t = dayKey(); const w0 = stats.workout().map(x => x.ex.id);
      [0, -1, -2, -4].forEach(n => { const day = addDays(t, n); const [y, m, d] = day.split('-'); store.add({ id: 's' + n, ex: 'lone-arrow', at: new Date(y, m - 1, d, 0, 1).getTime(), day, level: 3, best: 3, acc: 1, trials: 9, ms: 1 }); });
      const w1 = stats.workout().map(x => x.ex.id); store.add({ id: 'z', ex: w1[0], at: Date.now(), day: t, level: 3, best: 3, acc: 1, trials: 9, ms: 1 }); return { streak: stats.streak(), w0, w1, w2: stats.workout().map(x => x.ex.id), first: stats.workout()[0]?.done }; });
    assert.equal(r.streak, 3); assert.deepEqual(r.w1, r.w2); assert(r.first); if (await p.evaluate(() => Brain.exercises.length) === 12) { assert.equal(new Set(r.w1).size, 4); assert(!r.w1.includes('lone-arrow')); } return p;
  },
};
(async () => {
  const b = await chromium.launch(); let bad = 0;
  await Promise.all(Object.entries(tests).map(async ([n, f]) => { const c = await b.newContext(); const errs = []; c.on('weberror', e => errs.push(e.error().message)); await c.route(/^https/, r => r.abort());
    try { await f(c); assert.deepEqual(errs, []); console.log('ok  ', n); } catch (e) { bad++; console.log('FAIL', n, e.message.split('\n').slice(0, 6).join(' ')); } await c.close(); }));
  await b.close(); process.exit(bad ? 1 : 0);
})();
