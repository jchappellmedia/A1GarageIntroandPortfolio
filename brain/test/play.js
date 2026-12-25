/* Plays exercises in a real browser with a bot that knows the answers.
   node test/play.js [exercise-id ...] [--shots dir]   (needs Playwright) */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), args = process.argv.slice(2), si = args.indexOf('--shots');
const shots = si >= 0 ? args.splice(si, 2)[1] : null, TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise(r => server.listen(0, r)); const base = `http://localhost:${server.address().port}/index.html?test`;
  const browser = await chromium.launch(); let failed = 0;
  const open = async (o = {}) => { const calm = !!o.calm; const page = await (await browser.newContext({ viewport: { width: 390, height: 740 }, ...o, calm: undefined })).newPage(); page.errors = []; await page.addInitScript(calm => { if (location.protocol === 'http:' && !localStorage.getItem('sixfold.v1')) localStorage.setItem('sixfold.v1', JSON.stringify({ settings: { calm, evening: 0 } })); }, calm); page.on('pageerror', e => page.errors.push(e.message)); page.on('console', m => m.type() === 'error' && !/ERR_|Failed to load resource/.test(m.text()) && page.errors.push(m.text())); await page.route(/fonts\./, r => r.abort()); await page.goto(base); return page; };
  /* The bot answers inside the page: `good` is the chance it answers correctly. */
  const bot = (page, good) => page.evaluate(good => { let seen = null; clearInterval(window.__bot); window.__bot = setInterval(() => { const a = Brain.answer; if (!a || a === seen || performance.now() - a.at < 30) return; seen = a;
    const all = [].concat(a.answer).filter(x => x !== null && x !== undefined); const act = x => typeof x === 'string' ? document.dispatchEvent(new KeyboardEvent('keydown', { key: x, bubbles: true })) : x.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    if (Math.random() < good) all.forEach((x, i) => setTimeout(() => act(x), i * 25));
    else { const other = [...document.querySelectorAll('.stage button:enabled, .stage [data-hit]')].filter(b => !all.includes(b)); const n = Math.max(1, all.length); for (let i = 0; i < n; i++) if (other.length) setTimeout(() => act(other[i % other.length]), i * 25); } }, 15); }, good);
  const ids = args.length ? args : await (async () => { const p = await open(); const r = await p.evaluate(() => Brain.exercises.map(e => e.id)); await p.context().close(); return r; })();
  const pool = async (jobs, n = 3) => { const next = async () => { while (jobs.length) await jobs.shift()(); }; await Promise.all(Array.from({ length: n }, next)); };
  await pool(ids.flatMap(id => [['perfect', 1, 0.97, 1], ['guessing', 0.5, 0.1, 0.9], ['calm', 1, 0.97, 1]].map(([name, good, low, high]) => async () => {
    const page = await open({ calm: name === 'calm' });
    try {
      await page.evaluate(id => { Brain.answer = null; location.hash = 'exercises'; }, id); await page.click(`[data-play="${id}"]`); await page.waitForTimeout(450); await page.click('#begin'); await bot(page, good);
      await page.waitForSelector('.result, .card', { timeout: 120000 });
      if (await page.isVisible('#begin')) { await bot(page, 0.8); await page.evaluate(() => setInterval(() => document.querySelector('.intro #begin')?.click(), 100)); await page.waitForSelector('.result', { timeout: 60000 }); if (!/You fixed/.test(await page.textContent('.result'))) throw new Error('misses not fixed'); }
      const s = await page.evaluate(() => Brain.store.sessions.at(-1)); const wide = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
      const ok = s && s.acc >= low && s.acc <= high && !page.errors.length && !wide && (good < 1 || s.best === Math.min(20, s.trials));
      if (!ok) failed++; console.log(ok ? 'ok  ' : 'FAIL', id, name, s ? `acc ${s.acc.toFixed(2)} level ${s.level} best ${s.best}` : 'no session', page.errors.join(' | '), wide ? 'page too wide' : '');
    } catch (e) { failed++; console.log('FAIL', id, name, e.message.split('\n')[0], page.errors.join(' | ')); }
    await page.context().close();
  })));
  if (shots) { fs.mkdirSync(shots, { recursive: true });
    await pool(ids.flatMap(id => [['phone-1', 390, 740, 1, 'light'], ['phone-20', 390, 740, 20, 'light'], ['small-20', 360, 600, 20, 'dark'], ['desk-20', 1200, 760, 20, 'dark']].map(([n, w, h, level, scheme]) => async () => {
      const page = await open({ viewport: { width: w, height: h }, colorScheme: scheme });
      await page.evaluate(([id, level]) => { Brain.answer = null; document.querySelector('#player').hidden = false; document.querySelector('#player').innerHTML = '<div class="table"><header><b>' + id + '</b></header><div class="track"></div><div class="stage"></div><div class="verdict"></div></div>'; const s = Brain.stats.startLevel; Brain.stats.startLevel = () => level; Brain.store.sessions.push({ id: 'x', ex: id, at: 1, day: '2026-01-01', level, best: level, acc: 1, trials: 1, ms: 1 }); Brain.run(Brain.byId(id), document.querySelector('.stage'), { progress() {}, feedback: async () => {} }).done.catch(e => console.error(e)); }, [id, level]);
      await page.waitForFunction(() => Brain.answer, null, { timeout: 30000 }).catch(() => console.log('no answer asked', id, n)); await page.waitForTimeout(120);
      const cut = await page.evaluate(() => { const s = document.querySelector('.stage'); return s.scrollHeight > s.clientHeight + 2 || s.scrollWidth > s.clientWidth + 2; });
      if (cut) console.log('note:', id, n, 'stage content scrolls'); await page.screenshot({ path: path.join(shots, `${id}-${n}.png`) }); await page.context().close();
    }))); }
  await browser.close(); server.close(); console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
})();
