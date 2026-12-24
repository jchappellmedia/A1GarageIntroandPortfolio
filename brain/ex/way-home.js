/* Navigation: follow a walk through town, then point the way back to where it began. */
(() => {
  const { lerp, geo, int, pick } = Brain.util;
  const spec = l => ({
    legs: Math.round(lerp(l, 2, 7)), mode: l < 6 ? 'map' : l < 11 ? 'follow' : l < 14 ? 'compass' : 'turns',
    marked: l < 3, block: geo(l, 750, 330), read: geo(l, 4200, 1900),
  });
  // Reading order, so number keys run left to right and top to bottom. y grows downwards.
  const DIRS = [['northwest', -1, -1], ['north', 0, -1], ['northeast', 1, -1], ['west', -1, 0], ['east', 1, 0], ['southwest', -1, 1], ['south', 0, 1], ['southeast', 1, 1]];
  const deg = (x, y) => Math.atan2(x, -y) * 180 / Math.PI;        // clockwise from north
  const off = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);
  const walk = (n, face) => {
    const [name, hx, hy] = pick(DIRS), want = deg(hx, hy);        // choose the answer first, so all eight come up equally
    for (;;) {
      const p = [[0, 0]], legs = []; let h = face ?? int(0, 3);
      for (let i = 0; i < n; i++) {
        const turn = i ? n === 2 && hx * hy === 0 ? 2 : pick([1, 3]) : 0; h = (h + turn) % 4;
        const len = int(1, 3), [x, y] = p[i]; legs.push({ len, h, turn });
        p.push([x + [0, 1, 0, -1][h] * len, y + [-1, 0, 1, 0][h] * len]);
      }
      const [ex, ey] = p[n], span = k => Math.max(...p.map(q => q[k])) - Math.min(...p.map(q => q[k]));
      if (Math.hypot(ex, ey) >= 1.9 && off(deg(-ex, -ey), want) <= 12 && span(0) < 7 && span(1) < 7) return { name, want, p, legs };
    }
  };

  /* ---- the town: streets 60 apart, a house, a garden or a pond on every block ---- */
  const U = 60, WALL = ['#f2705a', '#8a1c50', '#2f49dd', '#f6b8a8'], ROOF = ['#8a1c50', '#f2705a', '#8ea0ff', '#c8483a'];
  const plot = (x, y) => {
    const k = Math.random(), i = int(0, 3), g = k < 0.62
      ? `<path fill="${WALL[i]}" d="M10 19H32V35H10z"/><path fill="${ROOF[i]}" d="M6 20 21 7 36 20z"/><path fill="#fff3ea" d="M18 26h6v9h-6z"/>`
      : k < 0.93 ? '<path stroke="#7a4a3c" stroke-width="3" d="M14 34V22M29 36V26"/><circle cx="14" cy="17" r="8.5" fill="#3f8f78"/><circle cx="29" cy="22" r="7" fill="#57ab8f"/>'
      : '<path fill="#7f95ff" d="M9 22c0-9 9-12 16-9s11 7 8 14-10 8-15 6-9-4-9-11z"/><path d="M15 21h7M20 27h7" stroke="#fff" stroke-width="2" stroke-linecap="round"/>';
    return `<g transform="translate(${x * U + 9} ${y * U + 9})"><rect width="42" height="42" rx="7" fill="var(--lawn)"/>${g}</g>`;
  };
  const town = (x0, y0, x1, y1) => { let o = `<rect x="${x0 * U - U}" y="${y0 * U - U}" width="${(x1 - x0 + 2) * U}" height="${(y1 - y0 + 2) * U}" fill="var(--street)"/>`; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) o += plot(x, y); return o; };
  const home = ([x, y]) => `<g class="home" transform="translate(${x * U} ${y * U})"><circle r="23" fill="#fff" stroke="#8a1c50" stroke-width="4"/><path d="M-13 0 0-12 13 0M-9-2V11H9V-2" fill="#f2705a" stroke="#8a1c50" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"/></g>`;
  const person = '<path d="M0-24 9-11H-9z" fill="#2f49dd" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><circle r="14" fill="#2f49dd" stroke="#fff" stroke-width="3.5"/><circle r="6" fill="#ffd9cf"/>';
  const put = ([x, y], h) => `translate(${x * U} ${y * U}) rotate(${h * 90})`;
  const bounds = p => { const m = (f, k) => f(...p.map(q => q[k])); return [m(Math.min, 0), m(Math.min, 1), m(Math.max, 0), m(Math.max, 1)]; };

  const NUM = ['', 'one block', 'two blocks', 'three blocks'], WAY = ['north', 'east', 'south', 'west'];
  const ARROW = '<path d="M0 34V-30M-24-8 0-32 24-8"/>', BEND = '<path d="M20 36V-2q0-12-12-12H-32M-14-34-34-14-14 6"/>';
  document.head.insertAdjacentHTML('beforeend', `<style>
.ex-way-home{container-type:size;--street:light-dark(#fbe3da,#4a2234);--lawn:light-dark(#fff9f5,#2c1220)}
.ex-way-home .town,.ex-way-home .note{width:min(100cqw,calc(100cqh - 64px),540px);aspect-ratio:1;flex:none;border-radius:18px}.ex-way-home .town{border:2.5px solid var(--line)}
.ex-way-home .note{background:var(--panel);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6%;text-align:center;padding:16px;font-size:clamp(24px,8cqw,34px);line-height:1.2;font-weight:700}.ex-way-home .note svg{width:42%;fill:none;stroke:var(--accent);stroke-width:12;stroke-linecap:round;stroke-linejoin:round}.ex-way-home .note small{font-size:17px;font-weight:500;color:var(--soft)}
.ex-way-home .rose{grid-template-columns:repeat(3,minmax(0,1fr));max-width:460px;gap:10px}.ex-way-home .rose .choice{padding:8px 2px;font-size:15px;line-height:1.2;min-height:min(23cqh,118px)}.ex-way-home .rose .choice:nth-child(5){grid-column:3}
.ex-way-home .rose .choice svg{display:block;margin:0 auto 6px;width:36px;height:36px;fill:none;stroke:currentColor;stroke-width:11;stroke-linecap:round;stroke-linejoin:round}.ex-way-home .rose .you{grid-area:2/2;display:grid;place-items:center;align-content:center;font-size:15px;font-weight:600;gap:4px}.ex-way-home .rose .you svg{width:min(56px,60%)}</style>`);
  Brain.register({
    id: 'way-home', name: 'Way home', skill: 'navigation',
    blurb: 'Follow a walk through town, then point the way back home.',
    how: ['A walk starts at home. Follow every stretch of it.', 'Then the town is covered. Point straight towards home from where the walk stopped.', 'Later the map moves with you, and then you get directions in words. North is always up.'],
    keys: 'Number keys 1 to 8, left to right and top to bottom',
    icon: '<path d="M6 22 17 12l11 10M9 20v14h16V20"/><path d="M42 40H31M35 35l-5 5 5 5M42 40V26" />',
    trials: 10,
    measure: l => { const s = spec(l); return `${s.legs} stretches, ${{ map: 'on a still map', follow: 'on a map that moves with you', compass: 'told as north, south, east and west', turns: 'told as left and right turns' }[s.mode]}${s.mode === 'map' || s.mode === 'follow' ? `, ${(s.block / 1000).toFixed(1)} seconds a block` : `, ${(s.read / 1000).toFixed(1)} seconds each`}`; },
    walk,                                                         // for checking routes in bulk
    async trial(ctx) {
      const s = spec(ctx.level), { stage } = ctx, w = walk(s.legs, s.mode === 'turns' ? 0 : undefined), n = s.legs;
      const [x0, y0, x1, y1] = bounds(w.p), frame = (x, y, r) => `${x * U - r} ${y * U - r} ${2 * r} ${2 * r}`;
      const draw = (view, x, y, X, Y, more) => { stage.querySelector('.town,.note,.rose')?.remove(); stage.insertAdjacentHTML('beforeend', `<svg class="town" viewBox="${view}" role="img" aria-label="A town seen from above">${town(x, y, X, Y)}${more}<g class="me">${person}</g></svg>`); return stage.querySelector('.town'); };
      const slide = (lo, hi) => int(hi - 6, lo);                  // where a 6 by 6 town may sit so the whole walk is on it
      const tx = slide(x0, x1), ty = slide(y0, y1), still = [frame(tx + 3, ty + 3, 205), tx, ty, tx + 6, ty + 6];
      if (s.mode === 'map' || s.mode === 'follow') {
        const follow = s.mode === 'follow';
        ctx.say('This is home. Follow the walk.');
        const svg = follow ? draw(frame(0, 0, 150), x0 - 3, y0 - 3, x1 + 3, y1 + 3, home([0, 0])) : draw(...still, home([0, 0])), me = svg.querySelector('.me');
        me.setAttribute('transform', put([0, 0], w.legs[0].h));
        await ctx.sleep(1500);
        ctx.say('Follow the walk.'); if (!s.marked) svg.querySelector('.home').remove();
        for (let i = 0; i < n; i++) {
          const [ax, ay] = w.p[i], [bx, by] = w.p[i + 1], { len, h } = w.legs[i], ms = s.block * len;
          me.setAttribute('transform', put([ax, ay], h)); await ctx.sleep(s.block * 0.7);
          await ctx.animate(ms, t => {
            const k = ctx.reduced ? Math.floor(t / ms * len + 1e-6) / len : t / ms, at = [ax + (bx - ax) * k, ay + (by - ay) * k];
            me.setAttribute('transform', put(at, h)); if (follow) svg.setAttribute('viewBox', frame(...at, 150));
          });
        }
        await ctx.sleep(500);
      } else {
        const turns = s.mode === 'turns', note = document.createElement('div'); note.className = 'note'; stage.append(note);
        const show = (art, text, small, spin = '') => note.innerHTML = `<svg viewBox="-50 -50 100 100" aria-hidden="true"><g transform="${spin}">${art}</g></svg><span>${text}</span><small>${small}</small>`;
        ctx.say('Picture the walk as you read.');
        show(ARROW, 'You leave home facing north', 'North is up'); if (!turns) note.querySelector('span').textContent = 'You start from home';
        await ctx.sleep(2000);
        for (let i = 0; i < n; i++) {
          const { len, h, turn } = w.legs[i], small = `${i + 1} of ${n}`;
          note.replaceChildren(); await ctx.sleep(220);           // a clear break, so a repeated instruction is noticed
          if (!turns) show(ARROW, `Walk ${NUM[len]} ${WAY[h]}`, small, `rotate(${h * 90})`);
          else if (!turn) show(ARROW, `Walk ${NUM[len]}`, small);
          else show(BEND, `Turn ${turn === 3 ? 'left' : 'right'}, walk ${NUM[len]}`, small, turn === 3 ? '' : 'scale(-1 1)');
          await ctx.sleep(s.read);
        }
      }
      stage.querySelector('.town,.note').remove();
      ctx.say('Which way is home from here?');
      const answer = ctx.choose(DIRS.map(([name, x, y]) => ({ value: name, label: name, html: `<svg viewBox="-50 -50 100 100" aria-hidden="true"><g transform="rotate(${deg(x, y)})">${ARROW}</g></svg>${name[0].toUpperCase() + name.slice(1)}` })), { correct: w.name, cols: 3, className: 'rose' });
      stage.querySelector('.rose').insertAdjacentHTML('beforeend', `<div class="you"><svg viewBox="-17 -17 34 34" aria-hidden="true">${person.replace(/^<path.*?\/>/, '')}</svg>You</div>`);
      const r = await answer;
      if (!r.ok) {                                                // lift the cover: the walk, home, and the straight way back
        ctx.say(`Home was to the ${w.name}.`);
        const [ex, ey] = w.p[n], line = w.p.map(q => q.map(v => v * U).join(' ')).join('L');
        draw(...still, `<path d="M${line}" fill="none" stroke="#fff" stroke-width="11" stroke-linejoin="round" stroke-linecap="round"/><path d="M${line}" fill="none" stroke="#2f49dd" stroke-width="6" stroke-dasharray="2 11" stroke-linejoin="round" stroke-linecap="round"/><path d="M${ex * U} ${ey * U}L0 0" stroke="#fff" stroke-width="13"/><path d="M${ex * U} ${ey * U}L0 0" stroke="#b3122e" stroke-width="7"/>${home([0, 0])}`)
          .querySelector('.me').setAttribute('transform', `translate(${ex * U} ${ey * U}) rotate(${deg(-ex, -ey)})`);
        await ctx.sleep(1500);
      }
      return { correct: r.ok, ms: r.ms };
    },
  });
})();
