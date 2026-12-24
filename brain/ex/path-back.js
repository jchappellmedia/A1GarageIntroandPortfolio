/* Memory: a frog hops across stepping stones; repeat its path, sometimes from end to start. */
(() => {
  const { lerp, geo, rand, sample, clamp } = Brain.util;
  /* A backwards path is one stone shorter, because reversing is about that much harder. */
  const spec = l => ({ len: Math.round(lerp(l, 2, 9)), stones: Math.round(lerp(l, 6, 12)), pace: geo(l, 1100, 480), back: l < 7 ? 0 : lerp(l, 0.2, 0.5) });
  const W = 340, H = 396;                                          // the pond, in drawing units; the sign sits below it
  document.head.insertAdjacentHTML('beforeend', `<style>
.ex-path-back .say{text-wrap:balance}@media(max-width:620px){.ex-path-back .say{min-height:3em}} /* always two lines, so the pond never shifts between watching and recalling */
.ex-path-back{--water:light-dark(#d5defd,#1b2354);--wave:light-dark(#aebcf6,#33408a);--bank:light-dark(#f8aea3,#6b2540);--rock:light-dark(#a87587,#8d5a6e);--rock-side:light-dark(#6f3c50,#4e2536);--lit:light-dark(#fffaf0,#fff1dc);--frog:#f0604d;--dark:#2b0f1c}
.ex-path-back .art{flex:0 1 640px;max-width:560px}
.ex-path-back .stone{cursor:pointer;outline:none}.ex-path-back .top{fill:var(--rock);stroke:var(--rock-side);stroke-width:2}.ex-path-back .side{fill:var(--rock-side)}
.ex-path-back .on .top{fill:var(--lit);stroke:var(--frog);stroke-width:6}
.ex-path-back .stone:focus-visible .top{stroke:var(--accent);stroke-width:6}
.ex-path-back .yes .top{fill:var(--lit);stroke:var(--good);stroke-width:6}.ex-path-back .no .top{fill:var(--lit);stroke:var(--bad);stroke-width:6}
.ex-path-back text{font:600 20px Figtree,system-ui,sans-serif;fill:var(--ink)}.ex-path-back .num{font-size:25px;fill:var(--dark);text-anchor:middle}
.ex-path-back .frog,.ex-path-back .num,.ex-path-back .mark{pointer-events:none}.ex-path-back .pip{fill:none;stroke:var(--ink);stroke-width:2.5}.ex-path-back .pip.in{fill:var(--ink)}
</style>`);
  const FROG = '<ellipse cy="14" rx="22" ry="6" fill="#2b0f1c" opacity=".22"/><path d="M-15 12c-13 2-13-14-3-15M15 12c13 2 13-14 3-15" fill="#c43c36"/><path d="M-19 0C-20-12-12-19 0-19S20-12 19 0C18 11 10 14 0 14S-18 11-19 0Z" fill="var(--frog)"/><path d="M-10 6C-7 14 7 14 10 6Z" fill="#ffd2c4"/><circle cx="-10" cy="-18" r="8" fill="var(--frog)"/><circle cx="10" cy="-18" r="8" fill="var(--frog)"/><circle cx="-10" cy="-19" r="5" fill="#fff"/><circle cx="10" cy="-19" r="5" fill="#fff"/><circle cx="-9" cy="-18" r="2.7" fill="#2b0f1c"/><circle cx="9" cy="-18" r="2.7" fill="#2b0f1c"/><path d="M-9-3Q0 5 9-3" fill="none" stroke="#2b0f1c" stroke-width="2.5" stroke-linecap="round"/><path d="M-13 14h9M4 14h9" stroke="#c43c36" stroke-width="5" stroke-linecap="round"/>';
  /* Loosely scattered spots, well apart and clear of the pond's round corners, listed from top to bottom. */
  const scatter = n => {
    for (let gap = n < 9 ? 96 : 82; ; gap *= 0.99) {
      const at = [];
      for (let t = 0; t < 300 && at.length < n; t++) {
        const p = { x: rand(42, W - 42), y: rand(42, H - 48) }, cx = Math.max(0, Math.abs(p.x - W / 2) - 63), cy = Math.max(0, Math.abs(p.y - H / 2) - 91);
        if (Math.hypot(cx, cy) < 65 && at.every(q => Math.hypot(p.x - q.x, p.y - q.y) > gap)) at.push(p);
      }
      if (at.length === n) return at.sort((a, b) => a.y - b.y);
    }
  };
  const blob = r => {
    const p = Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4 + rand(-.12, .12), k = r * rand(.95, 1.1); return [Math.cos(a) * k, Math.sin(a) * k * .8]; });
    const mid = i => p[i % 8].map((v, k) => ((v + p[(i + 1) % 8][k]) / 2).toFixed(1));
    return `M${mid(7)}` + p.map((q, i) => `Q${q.map(v => v.toFixed(1))} ${mid(i)}`).join('') + 'Z';
  };
  Brain.register({
    id: 'path-back', name: 'Path back', skill: 'memory',
    blurb: 'Watch a frog cross the pond, then tap the same stones in order.',
    how: ['Watch the frog hop from stone to stone.', 'When it has gone, tap the same stones in the same order.', 'On later levels some rounds run backwards: start from the last stone. You are told before the frog sets off.'],
    keys: 'Arrow keys or Tab to move between stones, Enter to choose',
    icon: '<ellipse cx="12" cy="37" rx="8" ry="5"/><ellipse cx="36" cy="28" rx="8" ry="5"/><ellipse cx="14" cy="13" rx="8" ry="5"/><path d="M17 29q4-9 11-6M29 20q-1-7-6-8" stroke-dasharray="1 6"/>',
    trials: 12,
    measure: l => { const s = spec(l); return `${s.len} of ${s.stones} stones${s.back ? `, or ${s.len - 1} backwards` : ''}, ${(s.pace / 1000).toFixed(1)} seconds each`; },
    async trial(ctx) {
      const s = spec(ctx.level), back = Math.random() < s.back, at = scatter(s.stones), r = s.stones < 9 ? 34 : 31;
      const path = sample([...at.keys()], s.len - back), want = back ? [...path].reverse() : path;
      ctx.say(back ? 'Backwards round: watch, then start from the last stone.' : 'Watch where the frog hops.');
      ctx.stage.insertAdjacentHTML('beforeend', `<svg class="art" viewBox="0 0 ${W} 436" role="group" aria-label="A pond with ${s.stones} stepping stones">
        <rect x="3" y="3" width="${W - 6}" height="${H - 6}" rx="104" fill="var(--water)" stroke="var(--bank)" stroke-width="6"/>
        <g fill="none" stroke="var(--wave)" stroke-width="3" stroke-linecap="round">${Array.from({ length: 9 }, (_, i) => `<path d="M${rand(40, 250).toFixed()} ${50 + i * 37}q11-7 22 0t22 0"/>`).join('')}</g>
        ${at.map((p, i) => { const d = blob(r); return `<g class="stone" data-hit="${i}" role="button" tabindex="0" aria-label="Stone ${i + 1}" transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})"><circle r="35" fill="transparent"/><path class="side" d="${d}" transform="translate(0 7)"/><path class="top" d="${d}"/></g>`; }).join('')}
        <g class="frog" visibility="hidden">${FROG}</g>
        <text x="6" y="424">${back ? '← Backwards' : 'Same order →'}</text>${want.map((_, i) => `<circle class="pip" cx="${W - 10 - (want.length - 1 - i) * 19}" cy="418" r="6"/>`).join('')}</svg>`);
      const svg = ctx.stage.querySelector('svg'), stones = [...svg.querySelectorAll('.stone')], frog = svg.querySelector('.frog'), pips = svg.querySelectorAll('.pip');
      let was = null;
      const place = p => `translate(${p.x.toFixed(1)}px,${(p.y - 6).toFixed(1)}px)`;
      const land = i => {                                          // light one stone and put the frog on it
        const p = at[i], ms = Math.min(220, s.pace * .35); stones.forEach((g, k) => g.classList.toggle('on', k === i));
        frog.setAttribute('visibility', 'visible'); frog.style.transform = place(p);
        if (was && !ctx.reduced && !ctx.testing) frog.animate([{ transform: place(was) }, { transform: place({ x: (was.x + p.x) / 2, y: (was.y + p.y) / 2 - 30 }) }, { transform: place(p) }], ms);
        was = p;
      };
      const leave = () => { stones.forEach(g => g.classList.remove('on')); frog.setAttribute('visibility', 'hidden'); was = null; };
      await ctx.sleep(back ? 2600 : 1000);
      for (const i of path) { land(i); await ctx.flash(s.pace); }
      leave(); await ctx.flash(250);
      const tap = () => ctx.wait(ok => {
        const click = e => { const g = e.target.closest('.stone'); if (g) ok(+g.dataset.hit); };
        const key = e => {
          const i = stones.indexOf(document.activeElement), dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
          if (dir) {                                               // nearest stone that way, favouring straight ahead
            e.preventDefault(); if (i < 0) return stones[0].focus();
            const cost = p => { const x = p.x - at[i].x, y = p.y - at[i].y, on = x * dir[0] + y * dir[1]; return on > 1 ? (x * x + y * y) / on : Infinity; };
            const costs = at.map(cost), k = costs.indexOf(Math.min(...costs)); if (costs[k] < Infinity) stones[k].focus();
          } else if (i >= 0 && !e.repeat && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); ok(i); }
        };
        svg.addEventListener('click', click); document.addEventListener('keydown', key);
        return () => { svg.removeEventListener('click', click); document.removeEventListener('keydown', key); };
      });
      ctx.say(back ? 'Your turn, backwards: start from the last stone.' : 'Your turn: tap the stones in the same order.');
      ctx.expect(want.map(i => stones[i]));
      const t0 = performance.now(); let n = 0, got;
      while (n < want.length) {
        got = await tap();
        if (n && got === want[n - 1]) continue;                    // an accidental double tap
        if (got !== want[n]) break;
        land(got); pips[n++].classList.add('in');
      }
      const ms = (performance.now() - t0) / want.length, correct = n === want.length;
      if (correct) await ctx.sleep(300);
      else {
        leave(); stones[want[n]].classList.add('yes'); stones[got].classList.add('no');
        ctx.say(`Not that one. Here is the ${back ? 'backwards' : 'right'} order.`);
        want.forEach((i, k) => { if (i !== want[n]) stones[i].classList.add('on'); stones[i].insertAdjacentHTML('beforeend', `<text class="num" y="9">${k + 1}</text>`); });
        const c = at[got]; svg.insertAdjacentHTML('beforeend', `<path class="mark" d="M${c.x + 17} ${c.y - 31}l16 16m0-16l-16 16" fill="none" stroke="var(--bad)" stroke-width="6" stroke-linecap="round"/>`);
        await ctx.sleep(clamp(700 + want.length * 130, 900, 1500));
      }
      return { correct, ms };
    },
  });
})();
