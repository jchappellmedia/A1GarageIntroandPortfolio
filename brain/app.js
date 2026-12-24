/* Sixfold screens: today, exercises, progress, about, and the player. */
(() => {
  'use strict';
  const { SKILLS, MAX, exercises, byId, store, stats, audio, util: { esc, mean } } = Brain;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const main = $('main'), player = $('#player');
  const VIEWS = ['today', 'exercises', 'progress', 'about'];
  const icon = (ex, c = '') => `<svg class="icon ${c}" viewBox="0 0 48 48" aria-hidden="true">${ex.icon}</svg>`;
  const lv = v => v === null ? 'Not trained yet' : `Level ${v.toFixed(1)}`;
  const skillName = id => SKILLS.find(s => s.id === id).name;
  const when = (key, o) => new Date(key + 'T12:00:00').toLocaleDateString(undefined, o);

  /* The brain: one lobe per skill, deepening as the skill's level rises. Illustrative, not anatomical. */
  const LOBES = {
    intelligence: ['M-9 0H250C225 90 260 170 225 265L-9 325Z', 142, 188],
    attention: ['M250 0H400C370 90 400 160 380 245C330 240 280 250 225 265C260 170 225 90 250 0Z', 314, 140],
    navigation: ['M400 0H650V150C570 165 520 190 470 240L380 245C400 160 370 90 400 0Z', 470, 124],
    speed: ['M650 150V420H470C480 330 450 290 470 240C520 190 570 165 650 150Z', 530, 256],
    memory: ['M-9 325L225 265C280 250 330 240 380 245L470 240C450 290 480 330 470 420H-9Z', 318, 304],
    people: ['', 492, 378],
  };
  const brain = () => {
    const paint = id => { const v = stats.skill(id), p = v === null ? 0 : 12 + 88 * (v - 1) / (MAX - 1); return { v, fill: `color-mix(in oklab, var(--lobe-lo), var(--lobe-hi) ${p.toFixed(0)}%)`, ink: p > 48 ? '#fff' : 'var(--lobe-ink)' }; };
    const cere = 'M412 372C408 330 455 318 500 322C550 318 582 345 570 382C556 420 500 430 462 418C432 412 414 396 412 372Z';
    const lobe = s => {
      const [d, x, y] = LOBES[s.id], c = paint(s.id), words = s.id === 'people' ? [s.name] : s.name.split(' ');
      return `<a href="#exercises" data-skill="${s.id}" aria-label="${s.name}: ${lv(c.v)}. See its exercises"><path class="lobe" d="${d || cere}" fill="${c.fill}" ${d ? 'clip-path="url(#skull)"' : ''}/>
        <text x="${x}" y="${y}" fill="${c.ink}">${words.map((w, i) => `<tspan x="${x}" dy="${i ? 25 : 0}">${w}</tspan>`).join('')}<tspan class="lv" x="${x}" dy="23">${c.v === null ? 'Not trained' : lv(c.v)}</tspan></text></a>`;
    };
    const skull = 'M90 270C40 230 50 140 120 110C150 50 250 20 320 40C400 10 500 50 530 110C600 140 610 220 575 265C585 310 540 340 500 335C440 345 400 330 370 350C320 385 230 380 200 345C180 320 175 300 150 298C120 300 100 290 90 270Z';
    return `<svg class="brain" viewBox="36 14 584 446" role="group" aria-label="Your six skills">
      <defs><clipPath id="skull"><path d="${skull}"/></clipPath></defs>
      <path class="stem" d="M392 340C400 390 398 420 420 456H470C452 420 452 390 456 340Z"/>
      ${lobe(SKILLS[3])}<path class="edge" d="${skull}"/>
      ${SKILLS.filter(s => s.id !== 'people').map(lobe).join('')}
      <g class="folds" clip-path="url(#skull)"><path d="M75 215C105 235 120 215 108 245M120 120C150 135 185 112 200 132M150 250C172 262 192 240 208 252M196 66C212 86 196 100 226 104M268 62C290 84 318 62 346 80M262 205C290 222 320 196 368 214M418 70C450 58 462 84 506 74M412 186C440 204 452 178 480 196M560 176C566 200 590 196 588 224M500 306C522 322 548 304 566 312M222 288C240 276 250 290 268 280M210 334C250 356 280 334 312 354M396 288C418 276 430 296 446 286M352 332C380 318 404 338 440 322"/></g>
      <path class="folds" d="M430 352C470 338 520 338 556 350M446 404C480 414 520 414 548 400"/></svg>`;
  };

  /* ---------- screens ---------- */
  const card = (ex, extra = '') => `<button type="button" class="ex" data-play="${ex.id}">${icon(ex)}<span><b>${esc(ex.name)}</b><small>${extra || esc(ex.blurb)}</small></span><em>${lv(stats.level(ex.id))}</em></button>`;
  const weekRow = () => { const w = stats.week(), n = w.filter(d => d.done).length, g = store.settings.goal;
    return `<ol class="week">${w.map(d => `<li class="${d.done ? 'done' : ''} ${d.today ? 'now' : ''}"><span aria-hidden="true">${when(d.key, { weekday: 'narrow' })}</span><i aria-label="${when(d.key, { weekday: 'long' })}: ${d.done ? 'trained' : d.future ? 'to come' : 'no training'}"></i></li>`).join('')}</ol>
      <p>${n >= g ? `Weekly goal met: ${n} ${n === 1 ? 'day' : 'days'}.` : `${n} of ${g} days this week.`}</p>`; };
  const views = {
    today() {
      const w = stats.workout(), left = w.filter(x => !x.done), s = stats.streak(), any = store.sessions.length;
      return `<section class="hero band"><div class="wrap"><div class="lead">
          <h1>${!left.length ? 'Today’s workout is done' : any ? 'Your workout is ready' : 'Six skills, a few minutes a day'}</h1>
          <p>${!left.length ? 'Come back tomorrow for a new set, or keep going with any exercise.' : any ? 'Four exercises from the skills you have rested longest. Each one adjusts to you as you play.' : 'Play short exercises that get harder as you improve. Each part of the brain deepens in color as that skill climbs.'}</p>
          ${left.length ? `<button type="button" class="go" data-workout>${left.length < w.length ? 'Continue workout' : 'Start workout'}</button>` : '<a class="go" href="#exercises">Pick an exercise</a>'}
          <p class="streak">${s ? `<b>${s}</b> ${s === 1 ? 'day' : 'days'} in a row` : 'Train today to start a streak.'}</p></div>${brain()}</div></section>
        <section class="band"><div class="wrap two"><div><h2>Today’s four</h2><ol class="set">${w.map(x => `<li class="${x.done ? 'done' : ''}">${card(x.ex, `${skillName(x.ex.skill)}${x.done ? ', done today' : ''}`)}</li>`).join('')}</ol></div>
          <div class="side"><h2>This week</h2>${weekRow()}<label for="goal">Weekly goal</label><select id="goal">${[1, 2, 3, 4, 5, 6, 7].map(n => `<option value="${n}" ${n === store.settings.goal ? 'selected' : ''}>${n} ${n === 1 ? 'day' : 'days'}</option>`).join('')}</select></div></div></section>`;
    },
    exercises() {
      return `<section class="band"><div class="wrap"><h1>Exercises</h1><p class="sub">Play any of them, any time. Every session counts toward your progress.</p>
        ${SKILLS.map(s => `<section class="skill" id="skill-${s.id}"><header><h2>${s.name}</h2><p>${s.about}</p></header><div class="exs">${exercises.filter(e => e.skill === s.id).map(e => card(e)).join('')}</div></section>`).join('')}</div></section>`;
    },
    progress() {
      const all = store.sessions;
      if (!all.length) return `<section class="band"><div class="wrap empty"><h1>Progress</h1><p class="sub">Finish one exercise and your levels will show here, session by session.</p><button type="button" class="go" data-workout>Start workout</button></div></section>`;
      const mins = new Set(all.map(s => s.day)).size, played = exercises.filter(e => stats.of(e.id).length);
      const up = played.map(e => { const a = stats.of(e.id); return { e, a, gain: a.length > 1 ? stats.level(e.id) - a[0].level : null }; });
      const best = up.filter(u => u.gain > 0.05).sort((x, y) => y.gain - x.gain)[0];
      return `<section class="band"><div class="wrap"><h1>${best ? `${esc(best.e.name)} is up ${best.gain.toFixed(1)} levels` : 'Your starting levels are set'}</h1>
        <p class="sub">${best ? 'That is your biggest gain, comparing your last three sessions with your first.' : 'Play each exercise again to see how far you move from here.'}</p>
        <dl class="tiles"><div><dt>Sessions</dt><dd>${all.length}</dd></div><div><dt>Days trained</dt><dd>${mins}</dd></div><div><dt>Current streak</dt><dd>${stats.streak()}</dd></div><div><dt>Exercises tried</dt><dd>${played.length} of ${exercises.length}</dd></div></dl>
        <h2>Level by skill</h2><div class="bars">${SKILLS.map(s => { const v = stats.skill(s.id); return `<div><span>${s.name}</span><i><b style="width:${v === null ? 0 : v / MAX * 100}%"></b></i><em>${v === null ? 'Not trained' : v.toFixed(1)}</em></div>`; }).join('')}</div>
        <h2>Level by session</h2><p class="sub">Each chart runs from level 1 to ${MAX}. Point at or tap a chart to read a session.</p>
        <div class="lines">${up.map(({ e, a, gain }) => `<figure data-ex="${e.id}"><figcaption><b>${esc(e.name)}</b><span class="read">${gain === null ? 'First session' : `${gain >= 0 ? '+' : '−'}${Math.abs(gain).toFixed(1)} since the start`}</span></figcaption><svg role="img" aria-label="${esc(e.name)}, ${a.length} ${a.length === 1 ? 'session' : 'sessions'}, latest level ${a[a.length - 1].level.toFixed(1)}"></svg></figure>`).join('')}</div>
        <details><summary>All sessions as a table</summary><div class="scroll"><table><thead><tr><th>Date</th><th>Exercise</th><th>Level</th><th>Correct</th></tr></thead><tbody>${[...all].reverse().slice(0, 300).map(s => `<tr><td>${when(s.day, { month: 'short', day: 'numeric' })}</td><td>${esc(byId(s.ex)?.name || s.ex)}</td><td>${s.level.toFixed(1)}</td><td>${Math.round(s.acc * 100)}%</td></tr>`).join('')}</tbody></table></div>${all.length > 300 ? '<p>Showing the latest 300.</p>' : ''}</details></div></section>`;
    },
    about() {
      const o = store.settings;
      return `<section class="band"><div class="wrap two"><div class="prose"><h1>How it works</h1>
        <p>Each exercise has ${MAX} levels. Answer well and it gets faster, longer or more crowded. Miss, and it eases off. It settles where you get about three in four right, which is hard enough to stretch you.</p>
        <p>Your level is the average difficulty over the second half of a session. It compares you with yourself only: there is no score against other people.</p>
        <h2>What to expect</h2><p>Practice reliably makes people better at the tasks they practice. Whether that carries over to everyday life is debated among researchers, and it varies by exercise. Sleep, exercise, hearing care and company matter too.</p>
        <p>Sixfold is for practice and fun. It is not a medical device and cannot diagnose or treat anything. If you are worried about your memory or thinking, talk to a doctor. The brain drawing is a picture, not a map of where skills live.</p></div>
        <div class="side form"><h2>Your settings</h2>
          <label for="length">Session length</label><select id="length">${[['short', 'Short'], ['standard', 'Standard'], ['long', 'Long']].map(([v, n]) => `<option value="${v}" ${o.length === v ? 'selected' : ''}>${n}</option>`).join('')}</select>
          <label class="check"><input type="checkbox" id="sound" ${o.sound ? 'checked' : ''}> Sounds for right and wrong answers</label>
          <h2>Your data</h2><p>${store.where === 'account' ? 'Progress is saved to your account on this page and to this browser.' : 'Progress is saved in this browser only. Copy a backup to move it or keep it safe.'}</p>
          <button type="button" id="copy">Copy backup</button><label for="paste">Restore from a backup</label><textarea id="paste" rows="3" placeholder="Paste your backup here"></textarea><button type="button" id="restore">Restore</button>
          <button type="button" id="reset" class="danger">Erase all progress</button><p id="note" role="status"></p></div></div></section>`;
    },
  };

  /* ---------- charts ---------- */
  const draw = fig => {
    const a = stats.of(fig.dataset.ex), svg = $('svg', fig), read = $('.read', fig), W = svg.clientWidth, H = 120; if (!W) return;
    const l = 26, r = 12, t = 10, b = 10, x = i => a.length < 2 ? l + (W - l - r) / 2 : l + (W - l - r) * i / (a.length - 1), y = v => t + (H - t - b) * (1 - (v - 1) / (MAX - 1));
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = [1, 10, 20].map(v => `<line class="grid" x1="${l}" x2="${W - r}" y1="${y(v)}" y2="${y(v)}"/><text x="${l - 6}" y="${y(v) + 4}">${v}</text>`).join('') +
      `<path class="line" d="M${a.map((s, i) => `${x(i).toFixed(1)} ${y(s.level).toFixed(1)}`).join('L')}"/><circle class="dot" cx="${x(a.length - 1)}" cy="${y(a[a.length - 1].level)}" r="5"/>`;
    const dot = $('.dot', svg), rest = fig.dataset.rest ??= read.textContent;
    svg.onpointermove = svg.onpointerdown = e => { const p = (e.clientX - svg.getBoundingClientRect().left - l) / (W - l - r), i = a.length < 2 ? 0 : Math.max(0, Math.min(a.length - 1, Math.round(p * (a.length - 1)))); dot.setAttribute('cx', x(i)); dot.setAttribute('cy', y(a[i].level)); read.textContent = `${when(a[i].day, { month: 'short', day: 'numeric' })}: level ${a[i].level.toFixed(1)}`; };
    svg.onpointerleave = () => { const i = a.length - 1; dot.setAttribute('cx', x(i)); dot.setAttribute('cy', y(a[i].level)); read.textContent = rest; };
  };
  const sizer = new ResizeObserver(es => es.forEach(e => draw(e.target)));

  const render = () => {
    const v = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'today';
    const open = !!$('details[open]', main), typed = $('#paste')?.value, f = document.activeElement?.id;
    sizer.disconnect(); main.innerHTML = views[v]();
    $$('nav a').forEach(a => a.getAttribute('href') === '#' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    if (open && $('details', main)) $('details', main).open = true;
    if (typed && $('#paste')) $('#paste').value = typed;
    if (f && main.querySelector('#' + CSS.escape(f))) document.getElementById(f).focus();
    $$('figure', main).forEach(x => sizer.observe(x));
  };

  /* ---------- player ---------- */
  let game = null, queue = [], locked = false;
  const show = html => { player.innerHTML = html; };
  const openPlayer = () => { player.hidden = false; document.body.classList.add('playing'); $$('.shell').forEach(e => e.inert = true); };
  const close = () => { game && game.end(); game = null; queue = []; player.hidden = true; player.replaceChildren(); document.body.classList.remove('playing'); $$('.shell').forEach(e => e.inert = false); render(); $('main .go, main button')?.focus({ preventScroll: true }); };
  const intro = ex => {
    openPlayer(); const l = stats.startLevel(ex.id), first = !stats.of(ex.id).length;
    show(`<div class="card intro"><button type="button" class="x" data-close aria-label="Close">×</button>${icon(ex, 'big')}<p class="tag">${skillName(ex.skill)}</p><h1 id="ptitle">${esc(ex.name)}</h1><ol>${ex.how.map(h => `<li>${esc(h)}</li>`).join('')}</ol>
      <p class="hint">${first ? 'Starts with two practice rounds that do not count.' : `You start at level ${l}: ${esc(ex.measure(l))}.`}${ex.keys ? ` Keyboard: ${esc(ex.keys)}.` : ''}${ex.audio ? ' Turn your sound on for this one.' : ''}</p><button type="button" class="go" id="begin">${first ? 'Start practice' : 'Start'}</button></div>`);
    $('#begin').onclick = () => { audio.unlock(); play(ex); }; $('#begin').focus();
  };
  const play = ex => {
    show(`<div class="table"><header><b id="ptitle">${esc(ex.name)}</b><span class="lvl"></span><button type="button" id="pause">Pause</button></header><div class="track" role="progressbar" aria-label="Session progress" aria-valuemin="0"><i></i></div><div class="stage"></div><div class="verdict" role="status"></div>
      <div class="over" hidden><div><h2>Paused</h2><p>This round starts fresh when you come back.</p><button type="button" class="go" id="resume">Resume</button><button type="button" id="quit">Leave without saving</button></div></div></div>`);
    const over = $('.over'), verdict = $('.verdict'), stage = $('.stage'), bar = $('.track');
    const g = game = Brain.run(ex, stage, {
      progress(p) { $('.lvl').textContent = p.practice ? `Practice ${p.i + 1} of ${p.total}` : `Level ${p.level}`; $('i', bar).style.width = p.practice ? 0 : p.i / p.total * 100 + '%'; bar.setAttribute('aria-valuemax', p.total); bar.setAttribute('aria-valuenow', p.practice ? 0 : p.i); },
      async feedback(ok, ctx) { audio.cue(ok); verdict.className = 'verdict show ' + (ok ? 'ok' : 'no'); verdict.textContent = ok ? 'Correct' : 'Not quite'; try { await ctx.sleep(ok ? 450 : 750); } finally { verdict.className = 'verdict'; verdict.textContent = ''; } },
    });
    const pause = () => { if (game !== g || !over.hidden) return; g.pause(); over.hidden = false; stage.inert = true; $('#resume').focus(); };
    const resume = () => { over.hidden = true; stage.inert = false; audio.unlock(); g.resume(); };
    $('#pause').onclick = pause; $('#resume').onclick = resume; $('#quit').onclick = close; player.pause = pause; player.resume = () => over.hidden ? pause() : resume();
    g.done.then(s => { if (game !== g) return; game = null; player.pause = player.resume = null; const before = stats.of(ex.id); const prev = before[before.length - 1], top = Math.max(0, ...before.map(b => b.level)); const saved = store.add(s); results(ex, s, prev, top, saved); },
      e => { if (e.name === 'AbortError') return; console.error(e); if (game !== g) return; game = null; player.pause = player.resume = null; show(`<div class="card"><h1 id="ptitle">That round broke</h1><p>Something went wrong in ${esc(ex.name)}. Nothing was saved from it.</p><button type="button" class="go" data-close>Back to Sixfold</button></div>`); });
  };
  const results = (ex, s, prev, top, saved) => {
    const d = prev ? s.level - prev.level : 0, next = queue[0];
    show(`<div class="card result">${icon(ex, 'big')}<p class="tag">${esc(ex.name)}</p><h1 id="ptitle">${!prev ? 'Your starting level is set' : s.level > top ? 'A new personal best' : d >= 0 ? 'Holding strong' : 'Good training'}</h1>
      <p class="score"><b>${s.level.toFixed(1)}</b><span>Level${prev ? `, ${d >= 0 ? 'up' : 'down'} ${Math.abs(d).toFixed(1)} from last time` : ` out of ${MAX}`}</span></p>
      <dl class="tiles"><div><dt>Correct</dt><dd>${Math.round(s.acc * 100)}%</dd></div><div><dt>Hardest cleared</dt><dd>Level ${s.best}</dd></div></dl><p class="hint">At level ${s.best}: ${esc(ex.measure(s.best))}.</p>
      ${saved ? '' : '<p class="hint">This browser would not save the result. Private browsing may be blocking storage.</p>'}
      <div class="row">${next ? `<button type="button" class="go" id="next">Next: ${esc(next.name)}</button>` : '<button type="button" class="go" data-close>Done</button>'}<button type="button" id="again">Play again</button>${next ? '<button type="button" data-close>Stop here</button>' : ''}</div></div>`);
    locked = true; setTimeout(() => locked = false, 400);           // a late tap from the last round must not skip this screen
    $('#next')?.addEventListener('click', () => { if (!locked) intro(queue.shift()); }); $('#again').onclick = () => { if (!locked) play(ex); };
    $('.go', player).focus();
  };

  /* ---------- events ---------- */
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-play],[data-workout],[data-close],[data-skill],#copy,#restore,#reset'); if (!t) return;
    const note = m => $('#note').textContent = m;
    if (t.dataset.play) { queue = []; intro(byId(t.dataset.play)); }
    else if ('workout' in t.dataset) { queue = stats.workout().filter(x => !x.done).map(x => x.ex); if (queue.length) intro(queue.shift()); else location.hash = 'exercises'; }
    else if ('close' in t.dataset) { if (!locked) close(); }
    else if (t.dataset.skill) { e.preventDefault(); location.hash = 'exercises'; render(); $('#skill-' + t.dataset.skill).scrollIntoView(); }
    else if (t.id === 'copy') { const txt = store.export(); navigator.clipboard.writeText(txt).then(() => note('Backup copied. Paste it somewhere safe.'), () => { $('#paste').value = txt; $('#paste').select(); note('Copying was blocked. The backup is in the box above: copy it from there.'); }); }
    else if (t.id === 'restore') { const r = store.import($('#paste').value); if (!r.error) $('#paste').value = ''; note(r.error || (r.added ? `Restored ${r.added} ${r.added === 1 ? 'session' : 'sessions'}.` : 'Everything in that backup is already here.')); }
    else if (t.id === 'reset') { if (t.dataset.sure) { store.reset(); note('All progress erased.'); } else { t.dataset.sure = 1; t.textContent = 'Tap again to erase everything'; setTimeout(() => { if (t.isConnected) { delete t.dataset.sure; t.textContent = 'Erase all progress'; } }, 4000); } }
  });
  document.addEventListener('change', e => { const t = e.target; if (t.id === 'goal') store.set({ goal: +t.value }); if (t.id === 'length') store.set({ length: t.value }); if (t.id === 'sound') store.set({ sound: t.checked }); });
  document.addEventListener('keydown', e => {
    if (player.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); if (player.resume) player.resume(); else if (!locked) close(); }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && player.pause) player.pause(); });
  addEventListener('hashchange', () => { if (!player.hidden) close(); else render(); scrollTo(0, 0); });
  store.onChange(() => { if (player.hidden) render(); });
  render(); Brain.connect();
})();
