/* People: name the feeling on a face that shows it only for a moment, then goes back to neutral. */
(() => {
  const { lerp, geo, pick, rand, sample } = Brain.util, Face = window.SixfoldFace;
  document.head.insertAdjacentHTML('beforeend', `<style>
.ex-read-look .seat{position:relative;flex:1 1 0;min-height:110px;max-height:380px;width:100%}.ex-read-look .seat svg{position:absolute;inset:0;width:100%;height:100%;visibility:hidden}
.ex-read-look .seat[data-on="0"] svg:nth-child(1),.ex-read-look .seat[data-on="1"] svg:nth-child(2),.ex-read-look .seat[data-on="2"] svg:nth-child(3){visibility:visible}
.ex-read-look .tray{width:100%;display:grid;justify-items:center;align-items:start;flex:none;min-height:calc(var(--n2)*64px - 8px)}.ex-read-look .choices{gap:8px;grid-template-columns:1fr 1fr}.ex-read-look .choice{min-height:56px;padding:6px}
@media(min-width:600px){.ex-read-look .tray{min-height:calc(var(--n3)*64px - 8px)}.ex-read-look .choices{grid-template-columns:repeat(3,1fr)}.ex-read-look .four .choices{grid-template-columns:repeat(4,1fr)}}
@media(max-width:599px) and (max-height:680px){.ex-read-look .tray:not(.four){min-height:120px}.ex-read-look .tray:not(.four) .choices{grid-template-columns:repeat(3,1fr)}.ex-read-look .choice{font-size:17px;padding:6px 2px}}</style>`);
  const ALL = ['happy', 'sad', 'angry', 'surprised', 'afraid', 'disgusted', 'calm'];
  const OPEN = Face.STYLES.filter(h => !['bob', 'fringe', 'wrap', 'parted'].includes(h));   // these would hide raised brows
  const spec = l => ({ ms: geo(l, 1200, 60), amount: lerp(l, 1, .35), n: l < 8 ? 4 : l < 14 ? 5 : 6, pool: l < 4 ? ALL.slice(0, 4) : ALL });
  Brain.register({
    id: 'read-look', name: 'Read the look', skill: 'people',
    blurb: 'Catch the feeling that crosses a face before it is gone.',
    how: ['Watch the dot. A face appears there with a feeling on it.', 'It soon goes back to a neutral look.', 'Pick the feeling you saw first. If the face never changed, that is calm.'],
    keys: 'Number keys pick an answer',
    icon: '<circle cx="24" cy="24" r="18"/><path d="M13 17q4-4 8-1M27 16q4-3 8 1M17 24v1M31 24v1M16 32q8 6 16 0"/>',
    trials: 24,
    measure: l => { const s = spec(l); return `Look shown for ${s.ms >= 1000 ? (s.ms / 1000).toFixed(1) + ' seconds' : Math.round(s.ms / 10) * 10 + ' ms'} at ${Math.round(s.amount * 100)}% strength, ${s.n} choices`; },
    async trial(ctx) {
      // The choices are drawn first and the answer from them, so the set of choices gives nothing away.
      const s = spec(ctx.level), set = sample(s.pool, s.n), feel = pick(set), who = Face.person(pick(OPEN));
      ctx.say('Watch the face');
      const seat = document.createElement('div'), tray = document.createElement('div'); seat.className = 'seat'; tray.className = 'tray' + (s.n === 4 ? ' four' : '');
      tray.style.setProperty('--n2', Math.ceil(s.n / 2)); tray.style.setProperty('--n3', s.n === 4 ? 1 : 2);
      seat.innerHTML = '<svg viewBox="0 0 200 210" aria-hidden="true"><rect width="200" height="210" rx="22" fill="#c8cffb"/><circle cx="100" cy="112" r="88" fill="#dfe3ff"/><circle cx="100" cy="106" r="6" fill="#2b0f1c"/></svg>' + Face.draw(who, feel, s.amount) + Face.draw(who);
      seat.dataset.on = 0; ctx.stage.append(seat, tray);
      await ctx.sleep(rand(600, 1000));
      seat.dataset.on = 1; await ctx.flash(s.ms);
      seat.dataset.on = 2; await ctx.sleep(350); ctx.say('Which feeling did you see?');
      const r = await ctx.choose(ALL.filter(f => set.includes(f)).map(f => ({ value: f, label: f[0].toUpperCase() + f.slice(1) })), { correct: feel, cols: 2, into: tray });
      if (!r.ok) { seat.dataset.on = 1; ctx.say(feel === 'calm' ? 'It was calm: the face never changed.' : `It was ${feel}. Look again.`); await ctx.sleep(1500); }
      return { correct: r.ok, ms: r.ms };
    },
  });
})();
