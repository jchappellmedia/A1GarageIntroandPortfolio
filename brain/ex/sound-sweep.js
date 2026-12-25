/* Brain speed: two quick gliding tones; say whether each one rose or fell. */
(() => {
  const { lerp, geo, pick } = Brain.util;
  const spec = l => ({ ms: geo(l, 250, 30), gap: geo(l, 500, 20), span: lerp(l, 1.1, 0.6) });      // span: octaves covered by a glide
  const WORD = { up: 'Rise', down: 'Fall' };
  const css = `.ex-sound-sweep .art{max-width:460px;--horn:light-dark(#96103c,#ff9f95);--lip:light-dark(#f8aea3,#a33a5c)}
.ex-sound-sweep .waves{opacity:0}.ex-sound-sweep .waves.on{opacity:1}
.ex-sound-sweep .choice{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:92px}.ex-sound-sweep .choice svg{width:92px;height:39px}
.ex-sound-sweep .answers{width:100%;flex:none;min-height:204px;display:grid;gap:12px;align-content:start;justify-items:center}.ex-sound-sweep .answers.more{min-height:260px}
.ex-sound-sweep .choices.one{max-width:280px}.ex-sound-sweep .choices.one .choice{min-height:60px}`;
  document.head.append(Object.assign(document.createElement('style'), { textContent: css }));
  const glide = (d, x, y) => `<path transform="translate(${x} ${y}) scale(1 ${d === 'up' ? 1 : -1})" d="M-17 13C-5 12 5 4 15-11M3-12l13-1 1 13" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`;
  const HORN = `<path d="M56 146V96Q56 84 68 82L112 74" fill="none" stroke="var(--accent)" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><path d="M84 71C112 68 130 50 144 22L166 112C146 92 118 86 88 90z" fill="var(--horn)"/><ellipse cx="155" cy="67" rx="17" ry="47" transform="rotate(-13 155 67)" fill="var(--lip)"/><ellipse cx="156" cy="67" rx="8" ry="27" transform="rotate(-13 156 67)" fill="var(--horn)"/><rect x="18" y="140" width="104" height="26" rx="7" fill="var(--horn)"/><path d="M34 153h72" stroke="var(--lip)" stroke-width="5" stroke-linecap="round"/><path class="waves" d="M190 40q9 24 0 50M206 30q14 34 0 70" fill="none" stroke="var(--accent)" stroke-width="5" stroke-linecap="round"/>`;
  const plate = (n, d) => `<circle cx="${n ? 352 : 266}" cy="66" r="36" fill="var(--panel)" stroke="var(--${d ? 'accent' : 'line'})" stroke-width="3"${d ? '' : ' stroke-dasharray="7 7"'}/>${d ? glide(d, n ? 352 : 266, 66) : `<text x="${n ? 352 : 266}" y="75" text-anchor="middle" font-size="26" font-weight="600" fill="var(--soft)">${n + 1}</text>`}<text x="${n ? 352 : 266}" y="130" text-anchor="middle" font-size="20" font-weight="600" fill="currentColor">${d ? WORD[d] : n ? 'Second' : 'First'}</text>`;

  /* Browsers keep sound off until asked, and it can take a moment to wake. */
  const wake = async ctx => {
    for (;;) {
      ctx.audio.unlock();
      for (let i = 0; i < 12 && !ctx.audio.ready; i++) await ctx.sleep(80);
      if (ctx.audio.ready || ctx.testing) return;
      ctx.say('No sound yet. Check your speakers or headphones, then try again.');
      await ctx.choose([{ value: 'again', label: 'Try the sound again' }], { cols: 1, className: 'one' });
      ctx.audio.prime(); ctx.stage.querySelector('.choices').remove();
    }
  };

  Brain.register({
    id: 'sound-sweep', name: 'Rise and fall', skill: 'speed', audio: true,
    blurb: 'Hear two quick sounds and tell whether each one goes up or down.',
    how: ['You hear two short sounds.', 'Did each one go up or down? Pick the pair.'],
    keys: '1 to 4',
    icon: '<path d="M6 34C13 33 18 24 21 13M14 16l7-4 4 7"/><path d="M28 13c1 11 6 20 14 21M43 26l-1 8-8 1"/>',
    trials: 20,
    measure: l => { const s = spec(l); return `Sounds of ${Math.round(s.ms)} ms, ${Math.round(s.gap)} ms apart`; },
    async trial(ctx) {
      const s = spec(ctx.level), pair = [pick(['up', 'down']), pick(['up', 'down'])], base = pick([700, 1200, 2000]), half = 2 ** (s.span / 2);
      await wake(ctx);
      ctx.say('Listen');
      ctx.stage.insertAdjacentHTML('beforeend', `<svg class="art" viewBox="0 8 400 162" aria-hidden="true">${HORN}<g class="heard">${plate(0)}${plate(1)}</g></svg><div class="answers${ctx.practice ? ' more' : ''}"></div>`);      // room kept for the answers, so nothing jumps
      const waves = ctx.stage.querySelector('.waves'), into = ctx.stage.querySelector('.answers'); let busy = false;
      const play = async () => {
        if (busy) return; busy = true; waves.classList.add('on');
        const over = ctx.audio.tones(pair.map((d, i) => ({ from: d === 'up' ? base / half : base * half, to: d === 'up' ? base * half : base / half, ms: s.ms, delay: i * (s.ms + s.gap) })));
        await ctx.sleep(2 * s.ms + s.gap + 120); await Promise.race([over, ctx.sleep(1200)]);          // a file can start a little late waves.classList.remove('on'); busy = false;
      };
      await ctx.sleep(700); await play();
      ctx.say('What did you hear?');
      const options = [['up', 'up'], ['up', 'down'], ['down', 'up'], ['down', 'down']].map(([a, b]) => ({ value: a + b, label: `${WORD[a]}, then ${WORD[b].toLowerCase()}`, html: `<svg viewBox="0 0 104 44" aria-hidden="true">${glide(a, 26, 22)}${glide(b, 78, 22)}</svg><span>${WORD[a]}, ${WORD[b].toLowerCase()}</span>` }));
      const answer = ctx.choose(options, { correct: pair.join(''), cols: 2, into });
      let again;
      if (ctx.practice) { again = document.createElement('button'); again.type = 'button'; again.textContent = 'Play again'; again.onclick = () => play().catch(() => {}); into.append(again); }
      const r = await answer; if (again) again.disabled = true;
      ctx.stage.querySelector('.heard').innerHTML = plate(0, pair[0]) + plate(1, pair[1]);
      if (!r.ok) { ctx.say(`It was a ${WORD[pair[0]].toLowerCase()}, then a ${WORD[pair[1]].toLowerCase()}`); await ctx.sleep(1300); }
      return { correct: r.ok, ms: r.ms };
    },
  });
})();
