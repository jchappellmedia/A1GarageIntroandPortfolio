/* Intelligence: work out the rules of a 3 by 3 grid of pictures and choose the missing ninth. */
(() => {
  const { lerp, int, pick, shuffle, sample } = Brain.util;
  /* ---- rules: each fills one feature of all nine cells. cost says how hard it is to spot. ---- */
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const DOMAIN = { shape: range(0, 4), fill: range(0, 3), count: range(1, 6), turn: range(0, 7), rays: range(1, 255) };
  const rows = f => [0, 1, 2].flatMap(r => f(r));
  const same = d => { const v = sample(DOMAIN[d], 3); return rows(r => [v[r], v[r], v[r]]); };
  const three = d => { const v = sample(DOMAIN[d], 3), s = pick([1, 2]); return rows(r => [0, 1, 2].map(c => v[(c + s * r) % 3])); };
  const step = ks => { const k = pick(ks), v = sample(DOMAIN.turn, 3); return rows(r => [0, 1, 2].map(c => (v[r] + k * c + 16) % 8)); };
  const mask = n => sample(range(0, 7), n).reduce((m, b) => m | 1 << b, 0);
  const RULES = [
    { on: 'shape', cost: 1, make: () => same('shape'), why: 'Each row keeps to one shape.' },
    { on: 'shape', cost: 2, make: () => three('shape'), why: 'Every row has the same three shapes.' },
    { on: 'fill', cost: 1, make: () => same('fill'), why: 'Each row keeps to one filling.' },
    { on: 'fill', cost: 2, make: () => three('fill'), why: 'Every row has the same three fillings.' },
    { on: 'count', cost: 1, make: () => { const up = Math.random() < 0.5, v = sample([1, 2, 3, 4], 3); return rows(r => up ? [v[r], v[r] + 1, v[r] + 2] : [v[r] + 2, v[r] + 1, v[r]]); }, why: 'The dots change by one at each step.' },
    { on: 'count', cost: 2, make: () => three('count'), why: 'Every row has the same three numbers of dots.' },
    { on: 'count', cost: 3, make: () => { const add = Math.random() < 0.5; return rows(() => { const a = int(1, 4), b = int(1, Math.min(3, 6 - a)); return add ? [a, b, a + b] : [a + b, b, a]; }); }, why: 'Add or take away the first two sets of dots to get the third.' },
    { on: 'turn', cost: 1.5, make: () => step([2, -2]), why: 'The ball moves a quarter turn at each step.' },
    { on: 'turn', cost: 2.5, make: () => step([1, -1, 3, -3]), why: 'The ball moves round by the same amount at each step.' },
    { on: 'rays', cost: 2.5, make: () => rows(() => { const a = mask(int(1, 3)), b = mask(int(1, 3)); return [a, b, a | b]; }), why: 'Put the first two sets of lines together to get the third.' },
    { on: 'rays', cost: 4, make: () => rows(() => { const a = mask(int(2, 4)), b = mask(int(2, 4)); return [a, b, a ^ b]; }), why: 'Put the lines together, but any shared line disappears.' },
  ];
  /* Everything a sensible solver could conclude about cell nine from the other eight, by rows and by columns. */
  const PATTERNS = {
    shape: [], fill: [], count: [(a, b) => 2 * b - a, (a, b) => a + b, (a, b) => a - b],
    turn: [(a, b) => (2 * b - a + 8) % 8], rays: [(a, b) => a | b, (a, b) => a ^ b, (a, b) => a & b, (a, b) => a & ~b, (a, b) => b & ~a],
  };
  const conclusions = (on, v) => {
    const out = new Set();
    for (const at of [(l, i) => v[l * 3 + i], (l, i) => v[i * 3 + l]]) {
      for (const f of [(a, b) => a === b ? a : NaN, ...PATTERNS[on]])
        if (f(at(0, 0), at(0, 1)) === at(0, 2) && f(at(1, 0), at(1, 1)) === at(1, 2)) out.add(f(at(2, 0), at(2, 1)));
      const set = new Set([at(0, 0), at(0, 1), at(0, 2)]), a = at(2, 0), b = at(2, 1);
      if (set.size === 3 && new Set([at(1, 0), at(1, 1), at(1, 2)]).size === 3 && [at(1, 0), at(1, 1), at(1, 2), a, b].every(x => set.has(x)) && a !== b) out.add([...set].find(x => x !== a && x !== b));
    }
    return out;
  };
  const fits = (on, v, answer) => { const s = conclusions(on, v); return s.size === 1 && s.has(answer); };

  /* Wrong sets of lines. A share picked afresh for each puzzle has more lines than the answer, so neither the fullest
     nor the emptiest option is a good guess; some build on other wrong ones, so the answer is not the typical one either. */
  const bits = m => range(0, 7).filter(b => m >> b & 1).length;
  const wrongRays = v => {
    const a = v[8], all = [a], lures = shuffle([v[6] | v[7], v[6] ^ v[7], v[6] & v[7], v[6], v[7]]), more = Math.random();
    for (let tries = 0; all.length < 4 && tries < 200; tries++) {
      const up = Math.random() < more, ok = x => x && !all.includes(x) && (up ? bits(x) > bits(a) : bits(x) < bits(a));
      const x = lures.find(ok) ?? range(0, 39).map(() => pick(all) ^ mask(int(1, 2))).find(ok);
      if (x) all.push(x);
    }
    return all.slice(1);
  };

  const combos = n => RULES.reduce((sets, r) => sets.concat(sets.filter(s => s.length < n && !s.some(q => q.on === r.on || (q.on + r.on).match(/^(turnrays|raysturn)$/))).map(s => [...s, r])), [[]]).filter(s => s.length === n);
  const SETS = [1, 2, 3, 4].map(combos), costOf = s => s.reduce((t, r) => t + r.cost, 0);
  const spec = l => ({ rules: l < 5 ? 1 : l < 11 ? 2 : l < 17 ? 3 : 4, budget: lerp(l, 1, 11), slack: lerp(l, 0.5, 1), options: l < 8 ? 4 : 6 });

  const make = l => {
    const s = spec(l), rules = pick(SETS[s.rules - 1].filter(c => Math.abs(costOf(c) - s.budget) <= s.slack + 1e-9));
    const plain = { shape: int(0, 4), fill: rules.some(r => r.on === 'count') ? 0 : pick([0, 1, 2]) }, vals = {};
    for (const r of rules) do vals[r.on] = r.make(); while (vals[r.on].some(v => !DOMAIN[r.on].includes(v)) || !fits(r.on, vals[r.on], vals[r.on][8]));
    const cells = range(0, 8).map(i => ({ ...plain, ...Object.fromEntries(rules.map(r => [r.on, vals[r.on][i]])) })), answer = cells[8];
    const other = on => {                                         // tempting wrong values: ones already in the grid, or from the wrong sum
      const v = vals[on], a = v[8];
      return on === 'rays' ? wrongRays(v) : [...new Set([...shuffle(v), ...shuffle(DOMAIN[on])])].filter(x => x !== a);
    };
    /* Options form a balanced set, so the answer is never the one that looks most like the others. */
    const on = shuffle(rules.map(r => r.on)), alt = on.map(other), value = (i, k) => k ? alt[i][k - 1] : answer[on[i]];
    const plan = on.length === 1 ? [[0], [1], [2], [3]]
      : on.length === 2 ? [0, 1].flatMap(a => range(0, s.options / 2 - 1).map(b => [a, b]))
      : (() => { const ring = [[0, 0, 1], [0, 1, 1], [0, 1, 0], [1, 1, 0], [1, 0, 0], [1, 0, 1]], z = pick(ring); return ring.map(p => { const q = p.map((x, i) => x ^ z[i]); return [...q, q[0] ^ q[1] ^ q[2]]; }); })();
    const options = shuffle(plan.map(p => ({ ...answer, ...Object.fromEntries(on.map((o, i) => [o, value(i, p[i])])) })));
    const right = options.filter(o => on.every(k => fits(k, vals[k], o[k])));
    return right.length === 1 && new Set(options.map(o => JSON.stringify(o))).size === s.options ? { rules, cells, options, right: options.indexOf(right[0]) } : make(l);
  };

  /* ---- drawing, on a 100 by 100 cell ---- */
  const INK = '#2b0f1c', FILL = ['#fff8f4', 'url(#ns-stripe)', '#f2705a', '#8a1c50'];
  const FORM = ['M-25 0a25 25 0 1 0 50 0a25 25 0 1 0-50 0z', 'M-22-22H22V22H-22z', 'M0-31 30 20H-30z', 'M-10-27H10V-10H27V10H10V27H-10V10H-27V-10H-10z', 'M-14-25H14L28 0 14 25H-14L-28 0z'];
  const spot = (n, dy) => (n < 4 ? [n] : n === 4 ? [2, 2] : [3, n - 3]).flatMap((k, row, all) => Array.from({ length: k }, (_, i) => [(i - (k - 1) / 2) * 12, dy + (row - (all.length - 1) / 2) * 12]));
  const draw = c => {
    let o = '';
    if (c.rays) for (let i = 0; i < 8; i++) if (c.rays >> i & 1) o += `<path d="M0-36V-42" transform="rotate(${i * 45})" stroke="#2f49dd" stroke-width="6" stroke-linecap="round"/>`;
    o += `<path d="${FORM[c.shape]}" fill="${FILL[c.fill]}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
    if (c.count) o += spot(c.count, c.shape === 2 ? 6 : 0).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.4" fill="${c.fill ? '#fff' : INK}" stroke="${INK}" stroke-width="1.8"/>`).join('');
    if (c.turn !== undefined) o += `<circle cy="-40" r="6.8" transform="rotate(${c.turn * 45})" fill="#2f49dd" stroke="${INK}" stroke-width="2"/>`;
    return `<g transform="translate(50 50)" fill="none">${o}</g>`;
  };
  const tile = '<rect x="1.5" y="1.5" width="97" height="97" rx="12" fill="#fff8f4"';
  document.head.insertAdjacentHTML('beforeend', `<style>
.ex-next-shape{container-type:size;gap:clamp(8px,2cqh,20px)}.ex-next-shape .grid9{height:min(calc(97cqh - 218px),100cqw,440px);aspect-ratio:1;flex:none}.ex-next-shape .grid9.told{flex:0 1 auto;min-height:0}.ex-next-shape .grid9.one{height:min(calc(97cqh - 150px),100cqw,440px)}
.ex-next-shape .choices{max-width:440px}.ex-next-shape .choice{padding:0;display:grid;place-items:center;min-height:0;height:76px;background:#fff8f4}.ex-next-shape .choice svg{height:66px;width:100%;display:block}.ex-next-shape .choice kbd{color:#6d4a58;top:1px;right:5px}.ex-next-shape .choice.right{border-width:5px}.ex-next-shape .choice.right kbd{color:#0b6b57;font-weight:700}.ex-next-shape .choice.wrong kbd{color:#b3122e;font-weight:700}
@container(min-height:560px){.ex-next-shape .choice{height:92px}.ex-next-shape .choice svg{height:80px}.ex-next-shape .grid9{height:min(calc(97cqh - 256px),100cqw,440px)}}</style>`);
  const kind = s => { const c = s.budget / s.rules; return c < 1.6 ? 'simple' : c < 2.3 ? 'medium' : 'tricky'; };
  Brain.register({
    id: 'next-shape', name: 'Missing piece', skill: 'intelligence',
    blurb: 'Work out how a grid of pictures fits together, then choose the piece that is missing.',
    how: ['Look along each row of the grid. The pictures follow one or more rules.', 'Watch the shapes, their filling, and any dots, lines or ball.', 'Choose the piece that completes the grid. There is no time limit.'],
    keys: 'Number keys',
    icon: '<rect x="6" y="6" width="36" height="36" rx="5"/><path d="M18 6v36M30 6v36M6 18h36M6 30h36" opacity=".5"/><path d="M36 33.5v5M33.5 36h5"/>',
    trials: 8,
    measure: l => { const s = spec(l); return `${s.rules} ${kind(s)} rule${s.rules > 1 ? 's at once' : ''}, ${s.options} pieces to choose from`; },
    make, fits,                                                   // for checking puzzles in bulk
    async trial(ctx) {
      const p = make(ctx.level), at = i => `translate(${i % 3 * 104} ${Math.floor(i / 3) * 104})`;
      ctx.say('Which piece is missing?');
      ctx.stage.insertAdjacentHTML('beforeend', `<svg class="grid9${p.options.length < 5 ? ' one' : ''}" viewBox="0 0 308 308" role="img" aria-label="A grid of nine pictures with the last one missing"><defs><pattern id="ns-stripe" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path fill="#fff8f4" d="M0 0H9V9H0z"/><path fill="#f2705a" d="M0 0H4.5V9H0z"/></pattern></defs>${p.cells.slice(0, 8).map((c, i) => `<g transform="${at(i)}">${tile} stroke="var(--line)" stroke-width="2"/>${draw(c)}</g>`).join('')}<g transform="${at(8)}" class="gap"><rect x="2.5" y="2.5" width="95" height="95" rx="12" fill="var(--panel)" stroke="var(--accent)" stroke-width="4" stroke-dasharray="9 7"/><text x="50" y="68" text-anchor="middle" font-size="52" font-weight="700" fill="var(--accent)">?</text></g></svg>`);
      const r = await ctx.choose(p.options.map((o, i) => ({ value: i, html: `<svg viewBox="0 0 100 100" aria-hidden="true">${draw(o)}</svg>`, label: `Piece ${i + 1}` })), { correct: p.right, cols: p.options.length < 5 ? 4 : 3 });
      ctx.stage.querySelector('.gap').innerHTML = `${tile} stroke="${r.ok ? 'var(--good)' : 'var(--accent)'}" stroke-width="5"/>${draw(p.cells[8])}`;
      if (!r.ok) {
        const got = p.options[r.value], broke = p.rules.find(q => got[q.on] !== p.cells[8][q.on]);
        ctx.say(broke.why); ctx.stage.querySelector('.grid9').classList.add('told'); await ctx.sleep(1500);
      }
      return { correct: r.ok, ms: r.ms };
    },
  });
})();
