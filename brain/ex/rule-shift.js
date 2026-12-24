/* Intelligence: sort a card by color, shape or number while the rule in force keeps changing. */
(() => {
  const { lerp, geo, pick, shuffle } = Brain.util;
  const spec = l => ({ rules: l < 4 ? ['color', 'shape'] : ['color', 'shape', 'number'], swap: lerp(l, 0.15, 0.5), limit: Brain.calm() ? 0 : geo(l, 7000, 1200), cue: geo(l, 1300, 550), hide: l >= 9 });
  const COLOURS = ['coral', 'blue', 'plum', 'gold'], SHAPES = ['circle', 'square', 'triangle', 'star'], COUNTS = ['one', 'two', 'three', 'four'], INK = '#2b0f1c';
  const HEX = ['#f2705a', '#2f49dd', '#8a1c50', '#eeb020'];
  // Every color also has a pattern of its own: plain, stripes, spots, grid.
  const over = ['', '<path d="M0 0V8M4 0V8" stroke="#fff" stroke-width="1.7"/>', '<circle cx="2" cy="2" r="1.5" fill="#fff"/><circle cx="6" cy="6" r="1.5" fill="#fff"/>', `<path d="M0 0H8V8" fill="none" stroke="${INK}" stroke-width="1.8"/>`];
  const defs = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${HEX.map((h, i) => `<pattern id="rs-${i}" width="8" height="8" patternUnits="userSpaceOnUse"><path fill="${h}" d="M0 0H8V8H0z"/>${over[i]}</pattern>`).join('')}</defs></svg>`;
  const D = ['M-17 0a17 17 0 1 0 34 0a17 17 0 1 0-34 0z', 'M-15-15H15V15H-15z', 'M0-18 19 15H-19z', 'M0-20 5.6-7.2 19.5-6 9 3.3 12.2 17 0 9.8-12.2 17-9 3.3-19.5-6-5.6-7.2z'];
  const SPOTS = [[[50, 60]], [[50, 34], [50, 86]], [[50, 31], [27, 85], [73, 85]], [[27, 33], [73, 33], [27, 87], [73, 87]]];
  const card = c => `<svg viewBox="0 0 100 120" aria-hidden="true"><rect x="2" y="2" width="96" height="116" rx="13" fill="#fff8f4" stroke="${INK}" stroke-width="2.5"/>${SPOTS[c.number].map(([x, y]) => `<path transform="translate(${x} ${y})" d="${D[c.shape]}" fill="url(#rs-${c.color})" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`).join('')}</svg>`;
  const label = c => `${COUNTS[c.number]} ${COLOURS[c.color]} ${SHAPES[c.shape]}${c.number ? 's' : ''}`;
  const SIGN = {
    color: '<path d="M4 8h9v16H4z" fill="#f2705a"/><path d="M13 8h9v16h-9z" fill="#2f49dd"/><path d="M22 8h9v16h-9z" fill="#eeb020"/>',
    shape: '<circle cx="8" cy="22" r="6"/><path d="M17 3l7 11H10zM21 16h11v11H21z"/>',
    number: '<circle cx="6" cy="16" r="3.6"/><circle cx="17" cy="11" r="3.6"/><circle cx="17" cy="21" r="3.6"/><circle cx="29" cy="7" r="3.6"/><circle cx="29" cy="16" r="3.6"/><circle cx="29" cy="25" r="3.6"/>',
  };
  document.head.insertAdjacentHTML('beforeend', `<style>
.ex-rule-shift{container-type:size}.ex-rule-shift .cue{display:flex;align-items:center;justify-content:center;gap:12px;min-height:50px;padding:6px 22px;border-radius:25px;border:2.5px solid var(--line);font-size:19px;font-weight:600;flex:none}
.ex-rule-shift .cue svg{width:35px;height:32px;fill:currentColor}.ex-rule-shift .cue.new{background:var(--accent);color:var(--on-accent);border-color:transparent}.ex-rule-shift .cue.new path[fill]{stroke:var(--bg);stroke-width:1.5}
.ex-rule-shift .slot{height:min(34cqh,240px);aspect-ratio:5/6;border:2.5px dashed var(--line);border-radius:13%/11%;flex:none}.ex-rule-shift .slot svg{display:block;width:100%;height:100%}
.ex-rule-shift .choices{gap:8px}.ex-rule-shift .choice{padding:22px 3px 3px}.ex-rule-shift .choice svg{display:block;width:100%;aspect-ratio:5/6;max-height:24cqh}</style>`);
  Brain.register({
    id: 'rule-shift', name: 'Rule shift', skill: 'intelligence',
    blurb: 'Sort cards by color, shape or number, and keep up when the rule changes.',
    how: ['Read the rule: sort by color, shape or number.', 'A card appears. Choose the pile below that matches it by that rule, and ignore everything else.', 'The rule changes now and then. Later on it is only shown when it changes. Each color also has its own pattern.'],
    keys: 'Number keys 1 to 4',
    icon: '<rect x="7" y="6" width="18" height="24" rx="4"/><rect x="24" y="19" width="17" height="23" rx="4"/><path d="M31 6c6 0 9 3 9 8M36 11l4 4 4-4"/><circle cx="16" cy="18" r="4"/>',
    trials: 28,
    measure: l => { const s = spec(l); return `${s.rules.length} rules, a change about every ${Math.round(1 / s.swap)} cards${s.limit ? `, ${(s.limit / 1000).toFixed(1)} seconds each` : ''}${s.hide ? ', rule shown only when it changes' : ''}`; },
    async trial(ctx) {
      const s = spec(ctx.level), m = ctx.memo;
      if (!m.piles) { const a = shuffle([0, 1, 2, 3]), b = shuffle([0, 1, 2, 3]); m.piles = [0, 1, 2, 3].map(i => ({ color: a[i], shape: b[i], number: i })); }
      const change = !m.rule || !s.rules.includes(m.rule) || (ctx.practice ? ctx.index === 1 : Math.random() < s.swap);
      const again = m.last === ctx.index; m.last = ctx.index;     // a pause cut this round short, so say the rule once more
      if (change && !again) m.rule = pick(s.rules.filter(r => r !== m.rule));
      const tell = change || again || ctx.index === 0;
      const rule = m.rule, [t, x, y] = shuffle([0, 1, 2, 3]);     // three different piles match, one for each rule
      const [r2, r3] = ['color', 'shape', 'number'].filter(r => r !== rule);
      const it = { [rule]: m.piles[t][rule], [r2]: m.piles[x][r2], [r3]: m.piles[y][r3] };
      ctx.say('Which pile does the card go on?');
      ctx.stage.insertAdjacentHTML('beforeend', `${defs}<div class="cue" role="status"></div><div class="slot"></div><div class="choices" style="--cols:4">${m.piles.map((p, i) => `<button type="button" class="choice" aria-label="Pile ${i + 1}: ${label(p)}">${card(p)}<kbd aria-hidden="true">${i + 1}</kbd></button>`).join('')}</div>`);
      const cue = ctx.stage.querySelector('.cue'), slot = ctx.stage.querySelector('.slot'), btns = [...ctx.stage.querySelectorAll('button')];
      const show = (text, fresh) => { cue.className = 'cue' + (fresh ? ' new' : ''); cue.innerHTML = text; };
      const named = `<svg viewBox="0 0 35 32" aria-hidden="true">${SIGN[rule]}</svg>Sort by ${rule}`;
      show(tell || !s.hide ? named : 'Same rule as before', tell);
      await ctx.sleep(tell ? s.cue : s.cue * 0.55);
      if (s.hide) show('Keep the rule in mind');
      slot.style.borderColor = 'transparent'; slot.innerHTML = card(it);
      ctx.expect(btns[t]);
      const r = await ctx.input(Object.fromEntries(btns.map((el, i) => [i, { keys: [String(i + 1)], el }])), { limit: ctx.practice ? 0 : s.limit });
      const correct = r.value !== null && +r.value === t;
      btns.forEach(b => b.disabled = true); btns[t].classList.add('right');
      if (!correct) {
        if (r.value !== null) btns[r.value].classList.add('wrong');
        show(named, true);
        ctx.say(`${r.value === null ? 'Out of time. ' : ''}The match by ${rule} was ${{ color: COLOURS[it.color], shape: SHAPES[it.shape] + 's', number: COUNTS[it.number] }[rule]}.`);
        await ctx.sleep(1300);
      }
      return { correct, ms: r.ms };
    },
  });
})();
