/* Brain speed: from one brief flash, take in the boat in the middle and the lighthouse off to the side. */
(() => {
  const { lerp, geo, pick, rand, int, shuffle } = Brain.util;
  const spec = l => ({ ms: geo(l, 500, 33), reach: lerp(l, 95, 168), rocks: Math.max(0, Math.round((l - 4) * 15 / 16)) });
  const DIRS = [['Top', 'w', '8'], ['Upper right', 'e', '9'], ['Right', 'd', '6'], ['Lower right', 'c', '3'], ['Bottom', 'x', '2'], ['Lower left', 'z', '1'], ['Left', 'a', '4'], ['Upper left', 'q', '7']];
  const spot = (i, r) => [200 + r * Math.sin(i * Math.PI / 4), 200 - r * Math.cos(i * Math.PI / 4)];
  const css = `.ex-side-glance .room{flex:1 1 auto;width:100%;min-height:0;container-type:size;display:grid;place-items:center}
.ex-side-glance .sea{position:relative;width:min(100cqw,100cqh,600px);aspect-ratio:1;--hull:light-dark(#96103c,#ff9f95);--sail:light-dark(#1f35d4,#a9b5ff)}
.ex-side-glance .sea>svg{position:absolute;inset:0;width:100%;height:100%}.ex-side-glance [data-hide]{visibility:hidden}
.ex-side-glance .boat,.ex-side-glance .way{position:absolute;padding:0;min-height:0;background:var(--bg);border:2.5px solid var(--line)}
.ex-side-glance .boat{width:25%;height:34%;top:33%;border-radius:14px;font-size:15px;line-height:1.15;font-weight:600;display:flex;flex-direction:column;align-items:center;justify-content:center}
.ex-side-glance .boat svg{width:74%;height:auto;flex:none}
.ex-side-glance .way{width:15%;height:15%;min-width:40px;min-height:40px;border-radius:50%;translate:-50% -50%;display:grid;place-items:center;color:var(--accent)}.ex-side-glance .way svg{width:58%}
.ex-side-glance button:enabled{border-color:var(--accent)}.ex-side-glance .way:disabled:not(.right,.wrong){opacity:.4}
.ex-side-glance button.picked{border-color:var(--ink);box-shadow:0 0 0 1.5px var(--ink)}.ex-side-glance button.right{border-color:var(--good);box-shadow:0 0 0 1.5px var(--good)}.ex-side-glance button.wrong{border:4px dashed var(--bad)}
.ex-side-glance button:is(.right,.wrong)::after{position:absolute;right:-7px;top:-7px;width:22px;height:22px;border-radius:50%;font:700 14px/22px Figtree,sans-serif;text-align:center;color:var(--bg)}
.ex-side-glance button.right::after{content:"✓";background:var(--good)}.ex-side-glance button.wrong::after{content:"✕";background:var(--bad)}`;
  document.head.append(Object.assign(document.createElement('style'), { textContent: css }));
  /* Two boats alike but for the sail; each about 84 by 84 around 0,0. */
  const SAIL = { pointed: 'M4-40 34 10H4zM-4-30V10h-24z', square: 'M-28-34H28L32 10H-32z' };
  const boat = k => `<path d="M0-42V20" stroke="var(--hull)" stroke-width="5" stroke-linecap="round"/><path d="${SAIL[k]}" fill="var(--sail)"/><path d="M-42 16H42L30 38Q28 41 24 41H-24Q-28 41-30 38z" fill="var(--hull)"/>`;
  const at = ([x, y], s) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${s}</g>`;
  const TOWER = '<path d="M-6-9H6L10 18H-10z" fill="var(--hull)"/><path d="M-7.500 0h15l1 7h-17z" fill="var(--bg)"/><path d="M-8-9V-13L0-20 8-13V-9z" fill="var(--sail)"/>';
  const ROCK = '<path d="M-17 18-13 1-4-6 2-15 11-7 17 18z" fill="var(--hull)"/><path d="M-4-6 1 4 11-7 2-15z" fill="var(--sail)"/>';
  /* Dense scribble in the picture's own colors, to wipe the after-image. */
  const mask = () => ['hull', 'sail', 'hull', 'sail', 'bg'].map(c => { let d = ''; for (let i = 0; i < 280; i++) { const r = 190 * Math.sqrt(Math.random()), t = rand(0, 7), a = rand(0, 7); d += `M${(200 + r * Math.cos(t)).toFixed()} ${(200 + r * Math.sin(t)).toFixed()}l${(20 * Math.cos(a)).toFixed()} ${(20 * Math.sin(a)).toFixed()}`; } return `<path d="${d}" stroke="var(--${c})"/>`; }).join('');

  Brain.register({
    id: 'side-glance', name: 'Side glance', skill: 'speed',
    blurb: 'Take in the middle and the edge of a scene in a single glance.',
    how: ['Keep your eyes on the dot in the middle.', 'A boat flashes up there, and a lighthouse flashes somewhere around it.', 'Choose the boat you saw, then the direction of the lighthouse. Ignore any rocks.'],
    keys: 'Left or right arrow for the boat, then the number pad or Q W E A D Z X C for the direction',
    icon: '<path d="M4 28c8-12 24-12 32 0-8 12-24 12-32 0z"/><circle cx="25" cy="27" r="4.500"/><path d="M40 6v10M35 11h10"/>',
    trials: 20,
    measure: l => { const s = spec(l); return `Flash of ${Math.round(s.ms)} ms${s.rocks ? `, ${s.rocks} ${s.rocks > 1 ? 'rocks' : 'rock'} to ignore` : ''}`; },
    async trial(ctx) {
      const s = spec(ctx.level), kind = pick(['pointed', 'square']), way = int(0, 7);
      const outer = shuffle([0, 1, 2, 3, 4, 5, 6, 7].filter(i => i !== way)).slice(0, s.rocks), inner = shuffle([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, s.rocks - outer.length);
      const scene = at([200, 200], boat(kind)) + at(spot(way, s.reach), TOWER) + outer.map(i => at(spot(i, s.reach), ROCK)).join('') + inner.map(i => at(spot(i, s.reach / 2), ROCK)).join('');
      ctx.say('Watch the dot');
      ctx.stage.insertAdjacentHTML('beforeend', `<div class="room"><div class="sea"><svg viewBox="0 0 400 400" aria-hidden="true"><circle cx="200" cy="200" r="198" fill="var(--panel)"/><circle class="dot" cx="200" cy="200" r="8" style="fill:var(--ink);stroke:none"/><g class="scene" data-hide>${scene}</g><g class="mask" data-hide fill="none" stroke-width="8" stroke-linecap="round">${mask()}</g></svg></div></div>`);
      const sea = ctx.stage.querySelector('.sea'), [dot, view, wipe] = ['.dot', '.scene', '.mask'].map(q => sea.querySelector(q)), show = (el, on) => el.toggleAttribute('data-hide', !on);
      await ctx.sleep(rand(800, 1300));
      show(dot, false); show(view, true); await ctx.flash(s.ms);
      show(view, false); show(wipe, true); await ctx.sleep(350); show(wipe, false);

      sea.insertAdjacentHTML('beforeend', ['pointed', 'square'].map((k, i) => `<button type="button" class="boat" style="left:${i ? 51 : 24}%" aria-label="${k} sail"><svg viewBox="-46 -46 92 90" aria-hidden="true">${boat(k)}</svg>${k === 'pointed' ? 'Pointed' : 'Square'}</button>`).join('')
        + DIRS.map(([name], i) => { const [x, y] = spot(i, 168); return `<button type="button" class="way" disabled style="left:${x / 4}%;top:${y / 4}%" aria-label="${name}"><svg viewBox="0 0 24 24" style="rotate:${i * 45}deg" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20V5M5 11l7-7 7 7"/></svg></button>`; }).join(''));
      const [P, S] = sea.querySelectorAll('.boat'), ways = [...sea.querySelectorAll('.way')], right = kind === 'pointed' ? P : S;
      const finish = async (b, ok, ms) => {
        if (!ok) { b.classList.add('wrong'); right.classList.add('right'); ways[way].classList.add('right'); ctx.say(b !== right && !b.matches('.way') ? `It was the ${kind} sail` : `The lighthouse was ${['at the top', 'upper right', 'on the right', 'lower right', 'at the bottom', 'lower left', 'on the left', 'upper left'][way]}`); await ctx.sleep(1400); }
        return { correct: ok, ms };
      };
      ctx.say('Which boat was in the middle?'); ctx.expect([right, ways[way]]);
      const one = await ctx.input({ pointed: { keys: ['ArrowLeft'], el: P }, square: { keys: ['ArrowRight'], el: S } }), mine = one.value === 'pointed' ? P : S;
      const tabbed = document.activeElement === mine; P.disabled = S.disabled = true;
      if (one.value !== kind) return finish(mine, false, 0);
      mine.classList.add('picked'); ways.forEach(b => { b.disabled = false; }); if (tabbed) ways[0].focus();
      ctx.say('Where was the lighthouse?');
      const two = await ctx.input(Object.fromEntries(DIRS.map(([, a, b], i) => [i, { keys: [a, b], el: ways[i] }])));
      ways.forEach(b => { b.disabled = true; });
      return finish(ways[two.value], +two.value === way, one.ms + two.ms);
    },
  });
})();
