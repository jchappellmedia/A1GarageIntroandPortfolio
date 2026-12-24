/* Memory: drawn cards go by one at a time and stop without warning; which card came N before the last? */
(() => {
  const { lerp, geo, int, sample, shuffle, rand } = Brain.util;
  const spec = l => ({
    back: l < 4 ? 1 : l < 8 ? 2 : l < 13 ? 3 : l < 17 ? 4 : 5,     // how far back the question reaches
    extra: Math.round(lerp(l, 1, 7)),                              // up to this many cards beyond the fewest possible, so learning just the first few does not pay
    pace: geo(l, 1500, 750), options: l < 9 ? 4 : 6,
    kinds: l < 6 ? 12 : l < 10 ? 8 : l < 14 ? 6 : l < 17 ? 5 : 4,  // fewer kinds in four finishes each: more lookalikes
    finishes: l < 6 ? 1 : 4,
  });
  /* Each drawing: name, color, the body that takes the finish, and line work on top. 100 by 100. */
  const ART = [
    ['fish', 'coral', 'M10 50C22 24 54 20 72 45L91 28Q85 50 91 72L72 55C54 80 22 76 10 50Z', '<circle cx="27" cy="45" r="4.5" fill="var(--edge)" stroke="none"/><path d="M42 33q9 17 0 34"/>'],
    ['mug', 'cobalt', 'M20 28H68V72Q68 84 56 84H32Q20 84 20 72Z', '<path d="M68 38h8q11 0 11 12t-11 12h-8M34 18q-5-5 0-10M52 18q-5-5 0-10"/>'],
    ['umbrella', 'plum', 'M8 54C10 26 28 14 50 14S90 26 92 54Q81 44 71 54Q60 44 50 54Q40 44 29 54Q19 44 8 54Z', '<path d="M50 14V7M50 54V82q0 9 9 9t9-9"/>'],
    ['mushroom', 'coral', 'M9 54C9 28 28 13 50 13S91 28 91 54Q91 60 84 60H16Q9 60 9 54Z', '<path d="M38 60q3 14-4 24q-1 5 4 5h24q5 0 4-5q-7-10-4-24"/>'],
    ['house', 'plum', 'M50 12L90 46H80V86H20V46H10Z', '<path d="M42 86V64h16v22Z" fill="var(--face)"/>'],
    ['pear', 'cobalt', 'M50 24C61 24 63 34 65 44C68 54 80 58 80 71C80 84 66 91 50 91S20 84 20 71C20 58 32 54 35 44C37 34 39 24 50 24Z', '<path d="M50 24q0-9 5-15M53 17q10-11 21-5q-8 11-21 5" />'],
    ['bell', 'coral', 'M50 16C69 16 75 31 75 47C75 63 79 68 87 76H13C21 68 25 63 25 47C25 31 31 16 50 16Z', '<path d="M50 16V9M41 78q0 11 9 11t9-11"/>'],
    ['kite', 'cobalt', 'M56 7L86 36L46 74L24 31Z', '<path d="M56 7L46 74M24 31L86 36M46 74q-14 2-10 10t-14 9"/>'],
    ['boat', 'plum', 'M52 10V62H13Q41 44 52 10Z', '<path d="M52 10V72M60 26q18 16 22 36H60ZM10 72H90q-6 17-20 17H30q-14 0-20-17Z"/>'],
    ['lamp', 'coral', 'M33 13H67L86 55H14Z', '<path d="M50 55V84M30 88q0-6 20-6t20 6ZM70 55v11"/>'],
    ['leaf', 'cobalt', 'M18 80C6 38 36 12 88 12C90 62 62 94 18 80Z', '<path d="M9 91Q32 58 66 34M38 61V41M38 61H59"/>'],
    ['snail', 'plum', 'M58 16C78 16 90 31 90 48S77 76 58 76S28 65 28 48S40 16 58 16Z', '<path d="M58 48q0-8 8-6t6 14t-17 7t-11-18t18-16M34 69Q18 72 17 52Q15 42 8 44M17 52Q20 40 14 36M17 60Q12 86 36 86H90q-2-10-14-14"/>'],
  ];
  const FINISH = ['', 'Striped', 'Dotted', 'Hollow'];
  const name = c => (FINISH[c.f] ? FINISH[c.f].toLowerCase() + ' ' : '') + ART[c.k][0];
  const face = c => { const [, hue, body, lines] = ART[c.k]; return `<svg viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke="var(--edge)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="${body}" fill="${c.f === 3 ? 'none' : `var(--${hue})`}"/>${c.f % 3 ? `<path d="${body}" fill="url(#ec-${c.f})"/>` : ''}${lines}</svg>`; };
  const DEFS = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><pattern id="ec-1" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="16" fill="var(--face)"/></pattern><pattern id="ec-2" width="17" height="17" patternUnits="userSpaceOnUse"><circle cx="8.5" cy="8.5" r="4.6" fill="var(--face)"/></pattern></svg>';
  document.head.insertAdjacentHTML('beforeend', `<style>
.ex-echo-cards .say{text-wrap:balance}
.ex-echo-cards{--face:light-dark(#fffaf6,#fff1ea);--edge:#2b0f1c;--coral:#f0705c;--cobalt:#4f66ea;--plum:#a3325f;--rim:light-dark(#d9a59b,#fff1ea)}
.ex-echo-cards .big{flex:0 1 auto;width:min(250px,64vw,40vh);aspect-ratio:5/6;background:var(--face);border:3px solid var(--rim);border-radius:20px;display:grid;place-items:center;padding:9%}.ex-echo-cards .big:empty{background:none;border-style:dashed;border-color:var(--line)}
.ex-echo-cards .big svg{width:100%}
.ex-echo-cards .row{display:flex;flex-wrap:nowrap;justify-content:center;gap:clamp(5px,1.6vw,12px);margin:0;width:100%;flex:none}
.ex-echo-cards .row div{flex:0 1 66px;text-align:center;font-size:15px;font-weight:600;line-height:1.6;white-space:nowrap}
.ex-echo-cards .row i{display:grid;place-items:center;aspect-ratio:5/6;border-radius:9px;border:2px solid var(--rim);background:repeating-linear-gradient(45deg,#8f2450 0 5px,#a3325f 5px 10px);font:700 30px Gabarito,Figtree,sans-serif}
.ex-echo-cards .row .ask{background:var(--face);color:var(--edge);border:4px solid var(--accent)}.ex-echo-cards .row .up{background:var(--face);padding:6%}.ex-echo-cards .row .up svg{width:100%}
.ex-echo-cards .choices{max-width:470px}.ex-echo-cards .four{max-width:310px}.ex-echo-cards .choice{background:var(--face);padding:8px;display:grid;place-items:center}.ex-echo-cards .choice svg{width:min(100%,92px,11.5vh)}.ex-echo-cards .choice kbd{color:#6d4a58}
.ex-echo-cards .choice.right{outline:5px solid var(--good);outline-offset:-3px}.ex-echo-cards .choice.wrong{outline:5px dashed var(--bad);outline-offset:-3px}.ex-echo-cards .choice.wrong svg{opacity:.45}
.ex-echo-cards .choice.right kbd{color:#0b6b57;font-weight:700}.ex-echo-cards .choice.wrong kbd{color:#b3122e;font-weight:700}
</style>`);
  Brain.register({
    id: 'echo-cards', name: 'Past cards', skill: 'memory',
    blurb: 'Cards go by one at a time. When they stop, look back in your mind.',
    how: ['Cards appear one at a time, then stop without warning.', 'Pick the card that came just before the last one.', 'On later levels you look further back: two, three, four or five cards before the last.'],
    keys: 'Number keys',
    icon: '<rect x="6" y="14" width="20" height="26" rx="4" opacity=".5"/><path d="M17 9h14a4 4 0 0 1 4 4v20" opacity=".7"/><path d="M42 20c0 14-6 20-20 20M28 34l-7 6 7 5"/>',
    trials: 20,
    measure: l => { const s = spec(l); return `${s.back} back, in a run of ${s.back + 1} to ${s.back + 1 + s.extra} cards, ${(s.pace / 1000).toFixed(1)} seconds each`; },
    async trial(ctx) {
      const s = spec(ctx.level), n = s.back + 1 + int(0, s.extra), goal = n - 1 - s.back, words = `${s.back === 1 ? 'just' : s.back} before the last`;
      const pool = sample(ART.map((_, k) => k), s.kinds).flatMap(k => FINISH.slice(0, s.finishes).map((_, f) => ({ k, f })));
      const mixed = shuffle(pool), run = mixed.slice(0, n), unseen = mixed.slice(n), target = run[goal];
      /* Wrong options are the target's neighbors in the run, so knowing which cards appeared is not enough; unseen ones only fill gaps. */
      const near = run.map((c, i) => ({ c, d: Math.abs(i - goal) + rand(0, 1.5) })).filter(o => o.c !== target).sort((a, b) => a.d - b.d).map(o => o.c);
      const options = shuffle([target, ...[...near, ...unseen].slice(0, s.options - 1)]);
      const row = document.createElement('div'); row.className = 'row'; row.setAttribute('aria-hidden', 'true');
      row.innerHTML = Array.from({ length: s.back + 1 }, (_, i) => `<div><i${i ? '' : ' class="ask"'}>${i ? '' : '?'}</i>${i === s.back ? 'Last' : i ? '' : `${s.back} back`}</div>`).join('');
      ctx.stage.insertAdjacentHTML('beforeend', DEFS); ctx.stage.append(row);
      ctx.say(`Remember the card ${words}.`);
      const fresh = ctx.memo.back !== s.back; ctx.memo.back = s.back;
      await ctx.sleep(fresh ? 2400 : 1000);
      const big = document.createElement('div'); big.className = 'big'; row.replaceWith(big);
      await ctx.flash(300);
      for (const c of run) {
        big.innerHTML = face(c); await ctx.flash(s.pace * .82);
        big.innerHTML = ''; await ctx.flash(s.pace * .18);
      }
      big.replaceWith(row); ctx.say(`Which card came ${words}?`);
      const r = await ctx.choose(options.map(c => ({ value: c, html: face(c), label: name(c) })), { correct: target, cols: s.options / 2, className: s.options === 4 ? 'four' : '' });
      if (!r.ok) {
        ctx.say(`It was the ${name(target)}.`);
        row.querySelectorAll('i').forEach((el, i) => { el.classList.add('up'); el.innerHTML = face(run[goal + i]); });
        await ctx.sleep(1500);
      }
      return { correct: r.ok, ms: r.ms };
    },
  });
})();
