/* Navigation: find the figure that has only been turned; the others are mirror images. */
(() => {
  const { lerp, int, pick, rand, shuffle } = Brain.util;
  const spec = l => ({ cells: Math.round(lerp(l, 4, 9)), angle: Math.round(lerp(l, 50, 180) / 5) * 5, options: l < 6 ? 2 : 3, limit: l < 8 || Brain.calm() ? 0 : Math.round(lerp(l, 18, 6) * 2) * 500, dot: l < 11 });
  /* ---- figures are joined squares that never equal their own mirror image ---- */
  const tidy = a => { const x = Math.min(...a.map(c => c[0])), y = Math.min(...a.map(c => c[1])); return a.map(c => (c[0] - x) + ',' + (c[1] - y)).sort().join(' '); };
  const spin = a => a.map(([x, y]) => [-y, x]), flip = a => a.map(([x, y]) => [-x, y]);
  const turns = a => { const b = spin(a), c = spin(b), d = spin(c); return [a, b, c, d].map(tidy); };
  const chiral = a => { const t = turns(a); return !t.includes(tidy(flip(a))) && new Set(t).size === 4; };
  const grow = n => {
    for (;;) {
      const a = [[0, 0]], has = (x, y) => a.some(c => c[0] === x && c[1] === y);
      while (a.length < n) {
        const [x, y] = pick(a), [dx, dy] = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]), p = [x + dx, y + dy];
        // at most two neighbors keeps the figure open and readable instead of a lump
        if (!has(...p) && a.filter(c => Math.abs(c[0] - p[0]) + Math.abs(c[1] - p[1]) === 1).length === 1) a.push(p);
      }
      const w = i => Math.max(...a.map(c => c[i])) - Math.min(...a.map(c => c[i]));
      if (chiral(a) && Math.max(w(0), w(1)) < 5) return a;
    }
  };
  const figure = (a, dot) => {
    // centre on the smallest circle round the figure, so it stays in frame at every angle
    const corners = a.flatMap(([x, y]) => [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]].map(([p, q]) => [x + p, y + q])); let cx = 0, cy = 0, far = 0;
    for (let i = 1; i < 400; i++) { let p; far = 0; for (const c of corners) { const d = Math.hypot(c[0] - cx, c[1] - cy); if (d > far) { far = d; p = c; } } if (i < 399) { cx += (p[0] - cx) / (i + 1); cy += (p[1] - cy) / (i + 1); } }
    const k = 46.5 / far;
    const box = ([x, y]) => `<rect x="${((x - cx - .5) * k).toFixed(2)}" y="${((y - cy - .5) * k).toFixed(2)}" width="${k.toFixed(2)}" height="${k.toFixed(2)}"/>`, all = a.map(box).join('');
    const [ex, ey] = a[dot] || [];
    return `<g fill="var(--edge)" stroke="var(--edge)" stroke-width="6" stroke-linejoin="round">${all}</g><g fill="var(--body)" stroke="var(--seam)" stroke-width="1.6">${all}</g>${dot >= 0 ? `<circle cx="${(ex - cx) * k}" cy="${(ey - cy) * k}" r="${k * .25}" fill="#2f49dd" stroke="#fff" stroke-width="2.4"/>` : ''}`;
  };
  const svg = (inner, angle, extra = '') => `<svg viewBox="-50 -50 100 100" ${extra}><g transform="rotate(${angle})">${inner}</g></svg>`;
  document.head.insertAdjacentHTML('beforeend', `<style>
.ex-turnabout{container-type:size;--edge:light-dark(#5e0f35,#ffd9cf);--body:light-dark(#f58671,#d9553f);--seam:light-dark(#d65f4b,#f0806b)}
.ex-turnabout .model{height:min(40cqh,300px);aspect-ratio:1;flex:none}.ex-turnabout .choices{gap:8px}.ex-turnabout .choice{padding:14px 2px 6px}.ex-turnabout .choice svg{display:block;width:100%;aspect-ratio:1;max-height:min(32cqh,200px)}
.ex-turnabout .clock{width:min(100%,560px);height:8px;border-radius:4px;background:var(--panel);overflow:hidden;flex:none}.ex-turnabout .clock i{display:block;height:100%;background:var(--accent);transform-origin:left;animation:turnabout-clock linear both}@keyframes turnabout-clock{to{transform:scaleX(0)}}</style>`);
  Brain.register({
    id: 'turnabout', name: 'Turnabout', skill: 'navigation',
    blurb: 'Turn a figure in your mind and pick it out from its mirror images.',
    how: ['Study the large figure at the top.', 'One figure below is the same one, turned like a wheel. The rest are mirror images.', 'Choose the one that has only been turned.'],
    keys: 'Number keys',
    icon: '<path d="M10 30h10V18h8v20H10z"/><path d="M26 8c9 0 14 6 14 14M36 18l4 5 4-5"/>',
    trials: 18,
    measure: l => { const s = spec(l); return `${s.cells} squares turned up to ${s.angle}°, ${s.options} to choose from${s.limit ? `, ${s.limit / 1000} seconds` : ''}`; },
    figures: { grow, chiral },                                    // for checking figures in bulk
    async trial(ctx) {
      const s = spec(ctx.level), cells = grow(s.cells);
      const ends = cells.map((_, i) => i).filter(i => cells.filter(d => Math.abs(d[0] - cells[i][0]) + Math.abs(d[1] - cells[i][1]) === 1).length === 1);
      const dot = s.dot ? pick(ends) : -1, base = ctx.level < 4 ? 0 : int(0, 71) * 5;
      const same = figure(cells, dot), mirror = figure(flip(cells), dot);
      let tilt; do tilt = Array.from({ length: s.options }, () => Math.round(rand(s.angle * 0.4, s.angle)) * pick([-1, 1])); while (tilt.some((a, i) => tilt.some((b, j) => j < i && Math.abs(((a - b) % 360 + 540) % 360 - 180) < 20)));
      const right = int(0, s.options - 1);
      ctx.say(`Which one has only been turned?${s.limit && ctx.reduced ? ` ${s.limit / 1000} seconds.` : ''}`);
      ctx.stage.insertAdjacentHTML('beforeend', svg(same, base, 'class="model" role="img" aria-label="The figure to find"') + (s.limit && !ctx.reduced ? `<div class="clock" aria-hidden="true"><i style="animation-duration:${s.limit}ms"></i></div>` : ''));
      const r = await ctx.choose(tilt.map((t, i) => ({ value: i, html: svg(i === right ? same : mirror, base + t, 'aria-hidden="true"'), label: `Figure ${i + 1}` })), { correct: right, cols: s.options, limit: s.limit });
      const clock = ctx.stage.querySelector('.clock i'); if (clock) clock.style.animationPlayState = 'paused';
      if (!r.ok) {                                                // turn the model round to meet the right answer
        ctx.say(`${r.value === null ? 'Out of time. ' : ''}It was figure ${right + 1}. Watch it turn.`);
        const g = ctx.stage.querySelector('.model g'), to = a => g.setAttribute('transform', `rotate(${base + a})`);
        if (ctx.reduced) to(tilt[right]); else await ctx.animate(900, t => { const k = t / 900; to(tilt[right] * k * k * (3 - 2 * k)); });
        await ctx.sleep(ctx.reduced ? 1400 : 600);
      }
      return { correct: r.ok, ms: r.ms };
    },
  });
})();
