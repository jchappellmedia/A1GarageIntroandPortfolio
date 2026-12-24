/* Attention: follow several marked birds while the whole flock drifts about, then point them out. */
(() => {
  const { lerp, rand, shuffle } = Brain.util;
  const W = 340, H = 380, D = 48, GAP = D + 3, R = D / 2 + 2;       // the sky, a bird, and how near two birds may come
  const spec = l => ({ marked: Math.round(lerp(l, 2, 6)), total: Math.round(lerp(l, 6, 14)), speed: lerp(l, 38, 118), ms: lerp(l, 4500, 8500) });
  const css = `.ex-flock .room{flex:1 1 auto;width:100%;min-height:0;container-type:size;display:grid;place-items:center}
.ex-flock .sky{position:relative;width:min(100cqw,100cqh*${W / H},560px);aspect-ratio:${W}/${H};background:var(--panel);border-radius:18px;overflow:hidden;--body:light-dark(#96103c,#ffb3a6);--wing:light-dark(#d95f5a,#d8576b)}
.ex-flock .cloud{position:absolute;inset:0;width:100%;height:100%;fill:var(--bg);opacity:.55}
.ex-flock .bird{position:absolute;left:0;top:0;width:${D / W * 100}%;height:auto;aspect-ratio:1;min-height:0;padding:0;border:0;border-radius:50%;background:none;color:var(--accent)}
.ex-flock .bird svg{display:block;width:100%;height:100%;overflow:visible}.ex-flock .bird:focus-visible{outline-offset:-1px}
.ex-flock .bird::before{content:"";position:absolute;inset:0;border-radius:50%;border:4px solid transparent}
.ex-flock .bird.on::before{border-color:var(--accent);background:color-mix(in oklab,var(--accent) 24%,var(--bg))}
.ex-flock .bird.hit::before{border-color:var(--good);background:var(--bg)}.ex-flock .bird.miss::before{border-color:var(--bad);border-style:dashed;background:var(--bg)}
.ex-flock .bird svg{position:relative}.ex-flock .bird::after{position:absolute;right:-4%;top:-4%;width:20px;height:20px;border-radius:50%;font:700 14px/20px Figtree,sans-serif;text-align:center;color:var(--bg)}
.ex-flock .bird.hit::after{content:"✓";background:var(--good)}.ex-flock .bird.miss::after{content:"✕";background:var(--bad)}`;
  document.head.append(Object.assign(document.createElement('style'), { textContent: css }));
  const BIRD = `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M20 30 17 42l7-5 7 5-3-12z" fill="var(--body)"/><path d="M24 17C15 14 8 19 5 30c7-4 12-3 18 1h2c6-4 11-5 18-1C40 19 33 14 24 17z" fill="var(--wing)"/><path d="M24 7c5 0 7 5 7 11 0 8-3 14-7 18-4-4-7-10-7-18 0-6 2-11 7-11z" fill="var(--body)"/><path d="m21.500 8.500 2.500-5 2.500 5z" fill="var(--accent)"/><g fill="var(--bg)"><circle cx="20.500" cy="13" r="1.500"/><circle cx="27.500" cy="13" r="1.500"/></g></svg>`;
  const CLOUDS = `<svg class="cloud" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="M36 96a16 16 0 0 1 3-32 26 26 0 0 1 49-6 20 20 0 0 1 28 38zM204 214a14 14 0 0 1 2-28 24 24 0 0 1 45-7 19 19 0 0 1 32 14 11 11 0 0 1 4 21zM58 330a13 13 0 0 1 2-26 22 22 0 0 1 41-5 17 17 0 0 1 24 31z"/></svg>`;

  /* Scatter without touching; a crowded draw starts again. */
  const scatter = n => { for (;;) { const a = []; for (let t = 0; t < 600 && a.length < n; t++) { const p = { x: rand(R, W - R), y: rand(R, H - R) }; if (a.every(q => Math.hypot(p.x - q.x, p.y - q.y) > GAP + 4)) a.push(p); } if (a.length === n) return a; } };
  const move = (birds, dt, speed) => {
    for (const b of birds) { b.a += b.turn * dt; b.x += Math.cos(b.a) * speed * dt; b.y += Math.sin(b.a) * speed * dt; if (Math.random() < dt * 0.8) b.turn = rand(-0.9, 0.9); }
    birds.forEach((p, i) => birds.slice(i + 1).forEach(q => {
      const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1; if (d >= GAP) return;
      const nx = dx / d, ny = dy / d, push = (GAP - d) / 2; p.x -= nx * push; p.y -= ny * push; q.x += nx * push; q.y += ny * push;
      const vp = Math.cos(p.a) * nx + Math.sin(p.a) * ny, vq = Math.cos(q.a) * nx + Math.sin(q.a) * ny; if (vp <= vq) return;
      const swap = (b, k) => { b.a = Math.atan2(Math.sin(b.a) + k * ny, Math.cos(b.a) + k * nx); }; swap(p, vq - vp); swap(q, vp - vq);
    }));
    for (const b of birds) {
      const c = Math.cos(b.a), s = Math.sin(b.a);
      if ((b.x < R && c < 0) || (b.x > W - R && c > 0)) b.a = Math.PI - b.a; if ((b.y < R && s < 0) || (b.y > H - R && s > 0)) b.a = -b.a;
      b.x = Math.min(W - R, Math.max(R, b.x)); b.y = Math.min(H - R, Math.max(R, b.y));
      b.face += Math.atan2(Math.sin(b.a - b.face), Math.cos(b.a - b.face)) * Math.min(1, dt * 9);
    }
  };
  const draw = b => { b.el.style.transform = `translate(${(b.x / D - 0.5) * 100}%,${(b.y / D - 0.5) * 100}%)`; b.art.style.transform = `rotate(${b.face + Math.PI / 2}rad)`; };

  Brain.register({
    id: 'flock', name: 'Flock', skill: 'attention',
    blurb: 'Keep your eye on a few birds as the whole flock moves around.',
    how: ['Some birds are ringed at the start. Remember which ones.', 'The rings vanish and the whole flock flies about. Keep following your birds.', 'When the flock stops, tap every bird that was ringed.'],
    keys: 'Tab to move between birds, Enter to choose',
    icon: '<path d="M6 18c5-5 9-4 12 2 3-6 7-7 12-2"/><path d="M22 36c4-4 7-3 10 2 3-5 6-6 10-2"/><circle cx="18" cy="17" r="14" stroke-dasharray="5 6" opacity=".5"/>',
    trials: 12,
    measure: l => { const s = spec(l); return `Follow ${s.marked} of ${s.total} birds for ${(s.ms / 1000).toFixed(1)} seconds`; },
    async trial(ctx) {
      const s = spec(ctx.level), marks = shuffle(Array.from({ length: s.total }, (_, i) => i < s.marked));
      const room = document.createElement('div'); room.className = 'room'; room.innerHTML = `<div class="sky">${CLOUDS}</div>`;
      const sky = room.firstChild, birds = scatter(s.total).map((p, i) => {
        const el = document.createElement('button'), a = rand(0, Math.PI * 2); el.type = 'button'; el.className = 'bird'; el.disabled = true; el.innerHTML = BIRD; sky.append(el);
        return { ...p, a, face: a, turn: rand(-0.9, 0.9), mark: marks[i], el, art: el.firstChild };
      });
      const targets = birds.filter(b => b.mark); birds.forEach(draw);
      ctx.say(`Remember the ${s.marked} ringed birds`); ctx.stage.append(room);
      await ctx.sleep(500); targets.forEach(b => b.el.classList.add('on'));
      await ctx.sleep(1700 + s.marked * 350); targets.forEach(b => b.el.classList.remove('on'));
      ctx.say('Keep following them'); await ctx.sleep(350);
      await ctx.animate(s.ms, (_, dt) => {
        const t = (ctx.testing ? dt : Math.min(dt, 50)) / 1000, n = Math.ceil(t / 0.01);      // a stutter must not make birds jump
        for (let i = 0; i < n; i++) move(birds, t / n, s.speed); birds.forEach(draw);
      });

      /* Tab order follows the picture, top to bottom. */
      [...birds].sort((p, q) => p.y - q.y || p.x - q.x).forEach((b, i) => { sky.append(b.el); b.el.setAttribute('aria-label', `Bird ${i + 1}`); b.el.disabled = false; });
      const tell = n => ctx.say(n ? `${n} found, ${s.marked - n} to go` : `Tap the ${s.marked} birds that were ringed`);
      const left = new Set(birds), t0 = performance.now(); let found = 0;
      tell(0); ctx.expect(targets.map(b => b.el));
      while (found < s.marked) {
        const r = await ctx.input(Object.fromEntries([...left].map(b => [birds.indexOf(b), { el: b.el }]))), b = birds[r.value];
        if (!b.mark) {
          b.el.classList.add('miss'); targets.forEach(t => t.el.classList.add(left.has(t) ? 'on' : 'hit')); ctx.say('Here are the ringed birds');
          await ctx.sleep(1500); return { correct: false, ms: 0 };
        }
        left.delete(b); found++; b.el.classList.add('hit'); b.el.setAttribute('aria-pressed', 'true'); if (found < s.marked) tell(found);
      }
      ctx.say('You kept up with them all');
      return { correct: true, ms: performance.now() - t0 };
    },
  });
})();
