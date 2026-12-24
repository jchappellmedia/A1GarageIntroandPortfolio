/* Attention: report the middle arrow's direction, ignore its neighbors, hold still on a stop ring. */
(() => {
  const { lerp, geo, pick, rand } = Brain.util;
  /* In calm mode the arrows fade after a moment instead, and the answer can take as long as it likes. */
  const spec = l => ({ limit: geo(l, 2400, 480), seen: geo(l, 1500, 200), clash: lerp(l, 0.35, 0.75), hold: l < 4 ? 0 : 0.22, flank: l < 3 ? 2 : l < 10 ? 4 : 6 });
  const arrow = (x, dir, ring) => `<g transform="translate(${x} 60) scale(${dir === 'left' ? -1 : 1} 1)"><path d="M-20 0H16M2-15 18 0 2 15" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></g>${ring ? `<circle cx="${x}" cy="60" r="33" fill="none" stroke="var(--bad)" stroke-width="7"/>` : ''}`;
  Brain.register({
    id: 'lone-arrow', name: 'Lone arrow', skill: 'attention',
    blurb: 'Follow the arrow in the middle while its neighbors try to mislead you.',
    how: ['Look at the arrow in the middle of the row.', 'Answer with the way it points: left or right. Ignore the others.', 'If the middle arrow is ringed in red, do nothing.'],
    keys: 'Left and right arrow keys',
    icon: '<path d="M10 24h26M28 14l10 10-10 10"/><path d="M8 10h6M8 38h6M34 6h6M34 42h6" opacity=".5"/>',
    trials: 30,
    measure: l => Brain.calm() ? `Arrows shown for ${(spec(l).seen / 1000).toFixed(1)} seconds, no hurry to answer` : `${(spec(l).limit / 1000).toFixed(1)} seconds to answer`,
    async trial(ctx) {
      const s = spec(ctx.level), dir = pick(['left', 'right']), other = dir === 'left' ? 'right' : 'left';
      const hold = ctx.practice ? ctx.index === 1 : Math.random() < s.hold, side = Math.random() < s.clash ? other : dir;
      ctx.say('Which way does the middle arrow point?');
      const n = s.flank / 2, w = (s.flank + 1) * 74 + 20;
      ctx.stage.insertAdjacentHTML('beforeend', `<svg class="art" viewBox="0 0 ${w} 120" style="max-width:${w}px" role="img" aria-label="A row of arrows"><circle cx="${w / 2}" cy="60" r="5" fill="currentColor"/></svg><div class="choices" style="--cols:2"><button type="button" class="choice">Left</button><button type="button" class="choice">Right</button></div>`);
      const svg = ctx.stage.querySelector('svg'), [L, R] = ctx.stage.querySelectorAll('button');
      await ctx.sleep(rand(500, 1000));
      svg.innerHTML = Array.from({ length: s.flank + 1 }, (_, i) => arrow(w / 2 + (i - n) * 74, i === n ? dir : side, i === n && hold)).join('');
      ctx.expect(hold ? null : dir === 'left' ? L : R);
      const easy = Brain.calm() && !ctx.practice; let open = true;
      if (easy) ctx.sleep(s.seen).then(() => { if (open) svg.innerHTML = `<circle cx="${w / 2}" cy="60" r="5" fill="currentColor"/>`; }).catch(() => {});
      const r = await ctx.input({ left: { keys: ['ArrowLeft'], el: L }, right: { keys: ['ArrowRight'], el: R } }, { limit: ctx.practice ? 6000 : easy ? (hold ? 2600 : 0) : hold ? Math.max(900, s.limit) : s.limit });
      open = false;
      const correct = hold ? r.value === null : r.value === dir;
      if (!correct) ctx.say(hold ? 'Ringed in red: hold still.' : r.value === null ? 'Out of time.' : `It pointed ${dir}.`);
      if (!correct) await ctx.sleep(700);
      return { correct, ms: hold ? 0 : r.ms };
    },
  });
})();
