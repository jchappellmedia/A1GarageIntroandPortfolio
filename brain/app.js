/* Sixfold screens: the path, practice, progress, about, and the player. */
(() => {
  'use strict';
  const { SKILLS, MAX, exercises, byId, store, stats, audio, game: G, fx, calm, night, FOCUS, mascot, sym, util: { esc, pick } } = Brain;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  $$('nav a').forEach((a, i) => a.insertAdjacentHTML('afterbegin', sym(['tabpath', 'tabgrid', 'tabbars', 'tabdials'][i])));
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
    const paint = id => { const v = stats.skill(id), p = v === null ? 0 : 12 + 88 * (v - 1) / (MAX - 1); return { v, fill: `color-mix(in oklab, var(--lobe-lo), var(--lobe-hi) ${p.toFixed(0)}%)`, ink: `light-dark(${p > 67 ? '#fff' : 'var(--lobe-ink)'}, ${p > 54 ? '#fff' : 'var(--lobe-ink)'})` }; };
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
  const plural = (n, w) => `${n} ${n === 1 ? w : w + 's'}`;
  const shows = b => !calm() || b.id[0] !== 's';                                   // calm mode never mentions streaks
  const weekRow = () => `<ol class="week">${stats.week().map(d => `<li class="${d.done ? 'done' : d.ice ? 'iced' : ''} ${d.today ? 'now' : ''}"><span aria-hidden="true">${when(d.key, { weekday: 'narrow' })}</span><i role="img" aria-label="${when(d.key, { weekday: 'long' })}: ${d.done ? 'trained' : d.ice ? 'saved by a streak freeze' : d.future ? 'to come' : 'no training'}">${d.done ? sym('tick') : d.ice ? sym('ice') : ''}</i></li>`).join('')}</ol>`;
  const meter = (have, goal, label) => `<div class="meter" role="progressbar" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="${goal}" aria-valuenow="${Math.min(have, goal)}"><i style="width:${Math.min(100, have / goal * 100)}%"></i><b>${Math.min(have, goal)} / ${goal}</b></div>`;
  const questList = qs => `<ul class="quests">${qs.map(q => `<li class="${q.done ? 'done' : ''}">${sym(q.done ? 'tick' : { one: 'star', xp: 'bolt', skills: 'cup', breathe: 'wind', aware: 'eye' }[q.id])}<div><b>${q.name}</b>${meter(q.have, q.goal, q.name)}</div><span>${sym('gem')}${G.PAY.quest}</span></li>`).join('')}</ul>`;
  const WEARS = { glasses: 'Glasses', scarf: 'Scarf', cap: 'Nightcap', party: 'Party hat' };
  const wardrobe = gems => `<ul class="wardrobe">${G.WEAR.map(w => { const own = G.owned().includes(w), on = store.settings.wear === w; return `<li>${mascot('happy', '', w)}<b>${WEARS[w]}</b><button type="button" data-wear="${w}" ${own || gems >= G.WEAR_PRICE ? '' : 'disabled'} aria-label="${own ? (on ? 'Take off' : 'Wear') : `Buy for ${G.WEAR_PRICE} gems`}: ${WEARS[w]}">${own ? (on ? 'Take off' : 'Wear') : `${sym('gem')}${G.WEAR_PRICE}`}</button></li>`; }).join('')}</ul>`;

  /* ---------- the path ---------- */
  const P = Brain.program, unitName = P.weekName, CK = Brain.checkin, SPAN = { short: 6, standard: 8, long: 9 };
  const about = () => `${G.PARTS} short exercises, about ${SPAN[store.settings.length]} minutes`;
  const STEP = 124, SWAY = [0, -62, -84, -40, 40, 84, 62, 0];
  const path = (unit, done, part, shut) => {
    let steps = []; for (let i = 0; i < G.LESSONS; i++) { steps.push({ n: unit * G.LESSONS + i }); if (i + 1 === G.CHEST_AFTER) steps.push({ chest: true }); }
    const flip = unit % 2 ? -1 : 1, opened = G.chests().has('e-chest-' + unit), ready = done >= unit * G.LESSONS + G.CHEST_AFTER;
    /* Finished days fold away, so today is always near the top. */
    const here = steps.findIndex(s => s.n === done), cut = here < 0 ? steps.length : here, hid = steps.slice(0, cut).filter(s => !s.chest).length; steps = steps.slice(cut);
    const folded = hid ? `<p class="past-days">${sym('tick')}${plural(hid, 'day')} done this week</p>` : ''; if (!steps.length) return folded;
    const at = steps.map((_, i) => [160 + flip * SWAY[i + cut], 62 + i * STEP]);
    const line = at.map(([x, y], i) => i ? `C${at[i - 1][0]} ${y - STEP / 2} ${x} ${y - STEP / 2} ${x} ${y}` : `M${x} ${y}`).join('');
    const now = steps.findIndex(s => s.n === done), guide = now >= 0 ? now : ready ? steps.length - 1 : 0, [gx, gy] = at[guide];
    return `${folded}<div class="trail ${hid ? 'cut' : ''}" style="height:${steps.length * STEP + 24}px"><svg viewBox="0 0 320 ${steps.length * STEP + 24}" aria-hidden="true"><path d="${line}"/></svg><ol>${steps.map((s, i) => {
      const pos = `style="left:${at[i][0]}px;top:${at[i][1]}px"`;
      if (s.chest) return `<li ${pos}><button type="button" class="node chest ${opened ? 'open' : ready ? 'ready' : ''}" ${ready && !opened ? `data-chest="${unit}"` : 'disabled'} aria-label="${opened ? 'Chest, opened' : ready ? 'Open the chest' : `Chest, opens after day ${G.CHEST_AFTER}`}">${sym('chest')}</button></li>`;
      const last = s.n % G.LESSONS === G.LESSONS - 1, state = s.n < done ? 'past' : s.n === done ? 'now' : 'ahead', label = `Day ${s.n % G.LESSONS + 1}, ${P.day(s.n).title}`, wait = state === 'now' && shut;
      return `<li ${pos}>${state === 'now' ? `<span class="bubble" aria-hidden="true">${wait ? 'Tomorrow' : part ? `${part} of ${G.PARTS}` : 'Today'}</span>` : ''}<button type="button" class="node ${wait ? 'ahead' : state}" ${state === 'now' && !wait ? 'data-lesson' : 'disabled'} aria-label="${esc(label)}, ${wait ? 'opens tomorrow' : { past: 'done', now: 'start', ahead: 'locked' }[state]}">${sym(state === 'past' ? 'tick' : state === 'ahead' && !last ? 'lock' : last ? 'cup' : 'star')}</button></li>`;
    }).join('')}</ol><div class="buddy" style="left:${gx > 160 ? gx - 175 : gx + 62}px;top:${gy - 52}px">${mascot(stats.days().has(Brain.dayKey()) ? 'cheer' : 'happy')}</div></div>`;
  };
  const views = {
    today() { return night() && !awake ? views.evening() : views.path(); },
    evening() {
      const late = new Date().getHours() < 6;
      return `<section class="dusk"><div>${mascot('sleepy')}<h1>${late ? 'Still awake?' : 'Winding down'}</h1>
        <p>${late ? 'If sleep is not coming, it is fine to put this down and do something quiet in dim light until you feel sleepy.' : G.today().done ? 'Today’s lesson is done. Nothing here needs doing tonight.' : 'Today’s lesson can wait. The program never skips ahead without you.'}</p>
        <button type="button" class="go" data-breathe="5">${sym('wind')}Breathe for 5 minutes</button><button type="button" data-well>What went well today</button><button type="button" data-one>One quiet exercise</button><button type="button" class="plain" id="awake">${G.today().done ? 'Show my path' : 'Show today’s lesson anyway'}</button></div></section>`;
    },
    path() {
      const at = G.today(), d = P.day(at.n), done = at.total, unit = d.week, easy = calm(), run = stats.run(), day = G.day(), goal = store.settings.daily, race = G.race(), gems = G.gems(), part = G.parts().length, next = part ? stats.plan()[0] : null, full = run.held >= G.MAX_FREEZES, owed = G.waiting(), shown = stats.days().size, rest = at.done && easy && !part;
      const more = `<section><h2>Today’s quests</h2>${questList(G.quests())}</section>
          <section><h2>Your ${easy ? 'week' : 'streak'}</h2>${weekRow()}${easy ? '' : `<div class="shop"><span>${sym('ice')}</span><p><b>Streak freeze</b>Saves your streak on a day you miss. You have ${run.held} of ${G.MAX_FREEZES}.</p><button type="button" id="freeze" ${full || gems < G.FREEZE ? 'disabled' : ''}>${full ? 'Full' : `${sym('gem')}${G.FREEZE}`}</button></div>`}</section>
          <section><h2>Dress up Wrinkle</h2><p class="purse">You have ${plural(gems, 'gem')}.</p>${wardrobe(gems)}</section>
          ${easy ? '' : `<section><h2>You against last week</h2>${race.before || race.now ? `<div class="race">${[['This week', race.now], ['Last week', race.before]].map(([n, v], i) => `<div><span>${n}</span><i><b class="${i ? 'then' : ''}" style="width:${v / Math.max(race.now, race.before, 1) * 100}%"></b></i><em>${v} XP</em></div>`).join('')}</div><p>${!race.before ? 'This week sets the mark to beat.' : race.now > race.before ? 'You are ahead of the same days last week.' : `${race.before - race.now + 1} XP to pull ahead of the same days last week.`}</p>` : '<p>Your XP this week will race your XP from last week.</p>'}</section>`}`;
      return `<div class="learn">${!shown ? '' : easy ? `<ul class="stats one" aria-label="Your totals"><li>${sym('star')}<b>${shown}</b><span>${shown === 1 ? 'day trained' : 'days trained'}</span></li></ul>` : `<ul class="stats" aria-label="Your totals"><li>${sym('flame', run.n ? '' : 'off')}<b>${run.n}</b><span>day streak</span></li><li>${sym('gem')}<b>${gems}</b><span>gems</span></li><li>${sym('bolt')}<b>${G.xp()}</b><span>total XP</span></li></ul>`}<section class="road">
          <div class="unit"><div><p>Week ${unit + 1}, day ${d.dow + 1}: ${unitName(unit)}</p><h1>${at.done ? 'Today is done' : part ? 'Pick up where you left off' : d.title}</h1><p>${at.done ? `Tomorrow: ${P.day(at.n + 1).title}.` : part ? `${d.title}: ${part} of ${G.PARTS} done. Next: ${esc(next.name)}` : about()}</p></div>
            ${rest ? '' : `<button type="button" class="go" data-lesson>${part ? 'Continue' : at.done ? 'Bonus lesson' : 'Start'}</button>`}${at.done ? `<p class="tip"><b>Try it today</b>${d.tip}</p>` : ''}<div class="small">${rest ? '<button type="button" data-lesson>Bonus lesson</button>' : shown ? '<button type="button" data-one>One exercise</button>' : ''}<button type="button" data-calm>${sym('wind')}Calm break</button></div></div>
          ${owed.length ? `<button type="button" class="owed" data-chest="${owed[0]}">${sym('chest')}${owed[0] === unit ? 'Open this week’s chest' : `Open your chest from week ${owed[0] + 1}`}</button>` : ''}
          ${shown && G.checkDue() ? `<button type="button" class="owed plain-card" data-check>${sym('eye')}<span>${G.checks().length ? 'Time for a check-in' : 'See where you are starting'}<small>A 5-minute check-in, whenever suits you</small></span></button>` : ''}
          ${path(unit, done, part, at.done)}
          <div class="later"><span>${sym('lock')}</span><p>Week ${unit + 2}<b>${unitName(unit + 1)}</b></p></div></section>
        <aside class="desk">${easy ? '' : `<section><h2>${day.xp >= goal ? 'Daily goal met' : 'Daily goal'}</h2>${meter(day.xp, goal, 'XP today')}<label for="daily">XP a day</label><select id="daily">${G.DAILY.map((n, i) => `<option value="${n}" ${n === goal ? 'selected' : ''}>${n} XP, ${['light', 'regular', 'serious', 'intense'][i]}</option>`).join('')}</select></section>`}
          ${easy ? `<details><summary>Quests, rewards and your week</summary><div class="desk in">${more}</div></details>` : more}</aside></div>`;
    },
    exercises() {
      return `<section class="band"><div class="wrap"><h1>Practice</h1><p class="sub">Want more of one thing? Full sessions here earn up to 20 XP and count toward your progress. Lessons on the path choose for you.</p>
        ${SKILLS.map(s => `<section class="skill" id="skill-${s.id}"><header><h2>${s.name}</h2><p>${s.about}</p></header><div class="exs">${exercises.filter(e => e.skill === s.id).map(e => card(e)).join('')}</div></section>`).join('')}</div></section>`;
    },
    results(h = 'h2') {
      const c = G.checks(), a = c[0], z = c.at(-1), wait = G.checkIn();
      if (!c.length) return `<section class="results"><${h}>Is it working?</${h}><p class="sub">A check-in measures you on tests you do not practice here, and asks about everyday slips. It takes 5 minutes. Do one now, then one every four weeks, and compare.</p><button type="button" class="go" data-check>Do the first check-in</button></section>`;
      const row = m => { const d = z[m.id] - a[m.id], good = m.up ? d > 0 : d < 0; return `<tr><th scope="row">${m.name}<small>${m.of}</small></th>${c.length > 1 ? `<td>${a[m.id]}</td>` : ''}<td><b>${z[m.id]}</b></td>${c.length > 1 ? `<td class="${d ? (good ? 'better' : 'worse') : ''}">${d ? `${Math.abs(d)} ${good ? 'better' : 'worse'}` : 'Same'}</td>` : ''}</tr>`; };
      return `<section class="results"><${h}>Is it working?</${h}><p class="sub">${c.length > 1 ? `Your first check-in next to your latest, ${when(z.day, { month: 'long', day: 'numeric' })}.` : 'This is your starting point.'} ${wait ? `Next check-in after ${plural(wait, 'more lesson')}.` : 'Your next check-in is ready.'}</p>
        <div class="scroll"><table class="checks"><thead><tr><td></td>${c.length > 1 ? '<th scope="col">First</th>' : ''}<th scope="col">${c.length > 1 ? 'Latest' : 'Start'}</th>${c.length > 1 ? '<th scope="col">Change</th>' : ''}</tr></thead><tbody>${CK.MEASURES.map(row).join('')}</tbody></table></div>
        <p class="sub">Scores move with sleep, mood and practice. Trust a change that lasts over two or more check-ins.</p>${c.length > 2 ? `<details class="log"><summary>Every check-in</summary><div class="scroll"><table><thead><tr><th>Date</th>${CK.MEASURES.map(m => `<th>${m.name}</th>`).join('')}</tr></thead><tbody>${[...c].reverse().map(e => `<tr><td>${when(e.day, { month: 'short', day: 'numeric' })}</td>${CK.MEASURES.map(m => `<td>${e[m.id]}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>` : ''}${wait ? '' : '<button type="button" class="go" data-check>Do the check-in</button>'}</section>`;
    },
    weeks() {
      const at = G.today(), now = Math.floor(at.n / 7), first = Math.floor(now / P.WEEKS.length) * P.WEEKS.length;
      return `<details class="fold"><summary>Your 13 weeks</summary><p class="sub">One lesson a day. ${at.total ? `You have done ${at.total} of ${P.DAYS * (first / P.WEEKS.length + 1)}.` : ''} Miss a day and the next lesson waits for you. Open a week to see its lessons and tips.</p>
        <div class="weeks">${P.WEEKS.map((_, i) => { const w = first + i, st = first ? -1 : [0, 4, 9].indexOf(i), did = Math.max(0, Math.min(7, at.total - w * 7)); return `${st < 0 ? '' : `<h3>${STAGES[st].name} <small>${['Learn the exercises and find your level', 'Two stretch rounds in each exercise', 'Three stretch rounds in each exercise'][st]}</small></h3>`}<details class="${w === now ? 'on' : ''}"><summary><b>${w + 1}</b><span>${unitName(w)}</span><i role="img" aria-label="${did} of 7 done">${Array.from({ length: 7 }, (_, k) => `<u class="${k < did ? 'did' : ''}"></u>`).join('')}</i></summary><ol>${Array.from({ length: 7 }, (_, k) => P.day(w * 7 + k)).map((d, k) => `<li class="${k < did ? 'did' : ''}"><b>${d.title}</b>${k < did ? `<span>${d.tip}</span>` : ''}</li>`).join('')}</ol></details>`; }).join('')}</div></details>`;
    },
    progress() {
      const all = store.sessions;
      if (!all.length) return `<section class="band"><div class="wrap empty"><h1>Progress</h1><p class="sub">Finish one lesson and your levels will show here.</p><button type="button" class="go" data-lesson>Start a lesson</button></div></section><section class="band"><div class="wrap">${views.results()}${views.weeks()}</div></section>`;
      const played = exercises.filter(e => stats.of(e.id).length), all14 = stats.gains();
      const up = played.map(e => { const a = stats.of(e.id); return { e, a, gain: stats.gain(e.id) }; });
      const badges = G.badges().filter(shows), proof = G.checks().length > 1, [a, b] = proof ? ['h2', 'h1'] : ['h1', 'h2'];
      const hero = `<section class="hero band"><div class="wrap"><div class="lead"><${a}>${all14.by >= 0.3 ? `Up ${all14.by.toFixed(1)} levels on average` : 'Your levels now'}</${a}>
        <p class="sub">${all14.n ? `Across ${plural(all14.n, 'exercise')}: your latest sessions against the ones where you first settled in. ` : 'After about three weeks, this shows how far you have moved. '}Each part of the brain deepens in color as that skill climbs.</p>
        </div>${brain()}</div></section>`;
      return `${proof ? `<section class="band"><div class="wrap">${views.results(b)}</div></section>${hero}` : hero}<section class="band"><div class="wrap">${proof ? '' : views.results(b)}${views.weeks()}
        <details class="fold"><summary>Badges, ${badges.filter(b => b.done).length} of ${badges.length}</summary><ul class="badges">${badges.map(b => `<li class="${b.done ? 'done' : ''}">${sym({ s: 'flame', c: 'bolt', l: 'cup', a: 'cup', m: 'cup' }[b.id[0]] || 'star')}<b>${b.name}</b><span>${b.how}${b.done ? '' : `<br>${b.have} of ${b.goal}`}</span></li>`).join('')}</ul></details>
        <details class="fold"><summary>Every exercise over time</summary><p class="sub">Each chart runs from level 1 to ${MAX}. Point at or tap a chart to read a session.</p>
        <div class="lines">${up.map(({ e, a, gain }) => `<figure data-ex="${e.id}"><figcaption><b>${esc(e.name)}</b><span class="read">${gain === null ? `Level ${a.at(-1).level.toFixed(1)}` : `${gain >= 0 ? '+' : '−'}${Math.abs(gain).toFixed(1)} since you settled in`}</span></figcaption><svg role="img" aria-label="${esc(e.name)}, ${a.length} ${a.length === 1 ? 'session' : 'sessions'}, latest level ${a[a.length - 1].level.toFixed(1)}"></svg></figure>`).join('')}</div>
        <details><summary>All sessions as a table</summary><div class="scroll"><table><thead><tr><th>Date</th><th>Exercise</th><th>Level</th><th>Correct</th></tr></thead><tbody>${[...all].reverse().slice(0, 300).map(s => `<tr><td>${when(s.day, { month: 'short', day: 'numeric' })}</td><td>${esc(byId(s.ex)?.name || s.ex)}</td><td>${s.level.toFixed(1)}</td><td>${Math.round(s.acc * 100)}%</td></tr>`).join('')}</tbody></table></div>${all.length > 300 ? '<p>Showing the latest 300.</p>' : ''}</details></details></div></section>`;
    },
    about() {
      const o = store.settings;
      const check = (id, on, name, note) => `<label class="check"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}><span>${name}<small>${note}</small></span></label>`;
      return `<section class="band"><div class="wrap two"><div class="form"><h1>Settings</h1>
          ${check('calm', o.calm, 'Calm mode', 'No time limits, easier rounds, and no streak to lose.')}
          ${check('focus', o.focus, 'Focus on memory and awareness', 'Every lesson has two memory exercises, at least one awareness exercise, and something different.')}
          ${check('sound', o.sound, 'Sound effects', 'Off by themselves during the evening.')}${check('listen', o.listen, 'Sound exercise', 'Rise and fall needs your ears. Turn this off and lessons use a silent one instead.')}<div class="hear"><button type="button" data-hear>Test the sound</button></div>
          ${check('haptics', o.haptics, 'Vibration', 'A light buzz with each answer, on phones that support it.')}
          <label for="evening">Evening wind-down starts at</label><select id="evening">${G.EVENINGS.map(h => `<option value="${h}" ${o.evening === h ? 'selected' : ''}>${h ? `${h - 12} PM` : 'Never'}</option>`).join('')}</select><p class="sub">Until 6 AM the screen turns warm and dim, sounds stop, and breathing comes first.</p>
          <label for="length">Lesson length</label><select id="length">${[['short', 'Short'], ['standard', 'Standard'], ['long', 'Long']].map(([v, n]) => [v, `${n}, about ${SPAN[v]} minutes`]).map(([v, n]) => `<option value="${v}" ${o.length === v ? 'selected' : ''}>${n}</option>`).join('')}</select>
          <h2>Your data</h2><p>${store.where === 'account' ? 'Progress is saved to your account on this page and to this browser.' : 'Progress is saved in this browser only. Copy a backup to move it or keep it safe.'}</p>
          <button type="button" id="copy">Copy backup</button><details id="back"><summary>Restore from a backup</summary><label for="paste">Your backup</label><textarea id="paste" rows="3" placeholder="Paste your backup here"></textarea><button type="button" id="restore">Restore</button></details>
          <button type="button" id="reset" class="danger">Erase all progress</button><p id="note" role="status"></p></div>
        <div class="prose"><details class="fold"><summary>How it works</summary>
        <p>The program runs for 13 weeks, with one lesson a day. Miss a day and nothing is lost: the next lesson waits. After today’s lesson you can play bonus lessons or practice, and they do not use up tomorrow’s.</p><p>A lesson is ${G.PARTS} short exercises. Stop any time: finished exercises are kept and the lesson picks up where you left it. Each exercise earns up to 10 XP, finishing a lesson adds 10, and eight right in a row adds 5.</p><p>Rounds you miss come back at the end of the lesson until you get each one right. You see a new round of the same kind, because the first one already showed its answer. If one keeps catching you, it gets a little easier. Second tries do not change your level.</p>
        <p>Each exercise has ${MAX} levels. Answer well and it gets harder. Miss, and it eases off. It settles where you get about ${o.calm ? 'four in five' : 'seven in ten'} right, so misses are part of it. Stretch rounds are two levels above yours. They start in week 2, and there are more of them from week 5 and again from week 10. They never change your level. Your level is the average difficulty over the second half of an exercise, and it compares you with yourself only.</p>
        </details><details class="fold"><summary>What to expect</summary><p>Practice reliably makes people better at the tasks they practice. Whether that carries over to everyday life is debated among researchers, and it varies by exercise. In reviews of trials with older adults, programs that train several skills carried over better than single-skill ones, by a small amount on average. Speed training gave some of the clearer everyday gains.</p><p>So Sixfold trains several skills, adapts to you, ends each lesson with something to use in real life, and has check-ins that measure you on tests you do not train. It cannot promise a result. The check-ins are there so you can see for yourself.</p><p>Sleep, regular movement, time with people and treating hearing or health problems matter for your brain too. An app does not replace them.</p>
        <p>In trials, slow breathing lowered stress and anxiety by a small to moderate amount on average. People who did it before bed reported better sleep, though measurements of their sleep were less clear.</p>
        <p>“Talk back to a thought” and “What went well” practice two habits from cognitive therapy and gratitude research. Dr. Daniel Amen teaches versions of both, and calls automatic negative thoughts “ANTs”. He is not involved with Sixfold. In one trial, short app exercises like these eased anxiety right afterward. They are not brain training, so they do not count toward your levels.</p>
        </details><p>Sixfold is for practice and fun. It is not a medical device and cannot diagnose or treat anything. If worry, sleep, attention or memory keep getting in your way, talk to a doctor. The brain drawing is a picture, not a map of where skills live.</p></div></div></section>`;
    },
  };

  /* The sound test. It asks what was heard, and tries the other way of playing when the answer is nothing. */
  const hear = async (box, step) => {
    const say = html => { if (box.isConnected) { box.innerHTML = html; $('button', box)?.focus({ preventScroll: true }); box.scrollIntoView({ block: 'center' }); } };
    if (step === 'yes') { audio.keep(box.dataset.by); return say('<p role="status"><b>Sound works.</b> Sixfold will keep playing it this way on this device.</p><button type="button" data-hear>Test again</button>'); }
    if (step === 'skip') { store.set({ listen: false }); if ($('#mute')) return $('#mute').click(); const now = $('.hear') || box; now.innerHTML = '<p role="status"><b>Done.</b> Lessons will use silent exercises instead. You can change this in Settings.</p>'; return; }
    const first = audio.way || 'file', second = first === 'file' ? 'live' : 'file';
    if (step === 'no' && box.dataset.by === second) return say(`<p role="status"><b>Sound is not getting through.</b> Check that the volume is up, silent mode is off, and no headphones or car are connected.</p><button type="button" data-hear>Try again</button><button type="button" data-hear="skip">Leave out the sound exercise</button><p class="sub">Details: ${esc(audio.report())}</p>`);
    const by = box.dataset.by = step === 'no' ? second : first;
    box.innerHTML = `<p role="status">${step === 'no' ? 'Trying another way. ' : ''}Listen: one tone goes up, then one goes down.</p>`;
    await audio.test(by); say('<p role="status">Did you hear two tones?</p><div class="row"><button type="button" data-hear="yes">Yes</button><button type="button" data-hear="no">No</button></div>');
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

  let shownFor = '', awake = false;
  const moment = () => Brain.dayKey() + night();
  const render = () => {
    if (!night()) awake = false;
    shownFor = moment(); document.documentElement.classList.toggle('night', night()); document.body.classList.toggle('calm', calm());
    const v = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'today';
    const open = new Set($$('details[open] > summary', main).map(s => s.textContent)), typed = $('#paste')?.value, f = document.activeElement?.id;
    sizer.disconnect(); main.innerHTML = views[v]();
    $$('nav a').forEach(a => a.getAttribute('href') === '#' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    $$('details > summary', main).forEach(s => { if (open.has(s.textContent)) s.parentNode.open = true; });
    if (typed && $('#paste')) $('#paste').value = typed;
    if (f && main.querySelector('#' + CSS.escape(f))) document.getElementById(f).focus();
    $$('figure', main).forEach(x => sizer.observe(x));
  };

  /* ---------- player ---------- */
  let game = null, locked = false, from = null, tour = 0;                         // tour changes whenever the player is closed or restarted
  const show = html => { player.innerHTML = html; };
  const openPlayer = () => { player.hidden = false; document.body.classList.add('playing'); $$('.shell').forEach(e => e.inert = true); };
  const close = () => { tour++; game && game.end(); game = null; player.pause = player.resume = null; player.hidden = true; player.replaceChildren(); document.body.classList.remove('playing'); $$('.shell').forEach(e => e.inert = false); render(); (from && $(`[data-play="${from}"]`, main) || $('main .go, main button:enabled'))?.focus({ preventScroll: true }); from = null; };
  const lock = () => { locked = true; setTimeout(() => locked = false, 400); };        // a late tap from the last round must not skip a screen
  const PRAISE = ['Nice', 'Got it', 'Great', 'Yes', 'Spot on', 'Well done', 'Sharp'];
  const FIXED = ['Fixed', 'Got it now', 'There it is'], MISS = ['Not quite', 'So close', 'Next one'], EASE = ['Good try', 'On to the next', 'Keep going'];
  const snapshot = () => ({ day: Brain.dayKey(), quests: G.quests().filter(q => q.done).map(q => q.id), badges: G.badges().filter(b => b.done).map(b => b.id), xp: G.day().xp, gems: G.gems() });

  /* The table both modes play on. `bar` is the share of the whole already done, `span` the share this exercise adds. */
  const play = (ex, { ms = 0, redo = null, bar = 0, span = 1, combo = { now: 0, best: 0, right: 0 } } = {}) => new Promise((done, fail) => {
    const mine = tour;
    show(`<div class="table"><header><button type="button" id="pause" aria-label="Pause">${'<svg class="sym" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h5v18H5zM14 3h5v18h-5z"/></svg>'}</button><div class="track" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="100"><i></i></div><span class="combo" aria-label="${calm() ? 'Right so far' : 'Right in a row'}">${sym(calm() ? 'star' : 'flame')}<b></b></span></header><p class="heading"><b id="ptitle">${esc(ex.name)}</b><span class="lvl"></span></p><div class="stage"></div><div class="verdict" role="status"></div>
      <div class="over" hidden><div>${mascot('think')}<h2>Paused</h2><p>Take your time. This round starts fresh when you come back.</p><ul class="recall">${ex.how.map(h => `<li>${esc(h)}</li>`).join('')}</ul><button type="button" class="go" id="resume">Keep going</button><button type="button" id="quit">${ms ? 'Stop here, keep what I finished' : redo ? 'Leave the rest' : 'Leave without saving'}</button></div></div></div>`);
    const over = $('.over'), verdict = $('.verdict'), stage = $('.stage'), track = $('.track'), flame = $('.combo');
    const setCombo = () => { const n = calm() ? combo.right : combo.now; flame.classList.toggle('lit', n > 1); $('b', flame).textContent = n; }; setCombo();
    let practising = false, stretch = false;
    const g = game = Brain.run(ex, stage, {
      progress(p) { practising = p.practice; stretch = !!p.stretch; $('.lvl').textContent = p.redo ? 'Second try' : p.practice ? `Practice ${p.i + 1} of ${p.total}` : `${stretch ? 'Stretch round, level' : 'Level'} ${p.level}`; $('.lvl').classList.toggle('stretch', stretch); const v = Math.round((bar + span * (p.practice ? 0 : p.share)) * 100); $('i', track).style.width = v + '%'; track.setAttribute('aria-valuenow', v); },
      async feedback(ok, ctx) {
        const next = practising || (stretch && !ok) ? combo.now : ok ? combo.now + 1 : 0, big = ok && !practising && next % 5 === 0;
        fx(big || (stretch && ok) ? 'streak' : ok ? 'right' : 'miss', practising ? 1 : next); verdict.className = 'verdict show ' + (ok ? 'ok' : 'no'); verdict.textContent = big && !calm() ? `${next} in a row!` : stretch ? (ok ? 'Stretch cleared!' : 'That was a hard one. No cost') : ok ? pick(redo ? FIXED : PRAISE) : redo ? 'It will come back' : pick(calm() ? EASE : MISS);
        try { await ctx.sleep(big || stretch ? 1000 : ok ? 500 : 800); if (ok && !practising) combo.right++; combo.now = next; combo.best = Math.max(combo.best, next); setCombo(); } finally { verdict.className = 'verdict'; verdict.textContent = ''; }
      },
    }, { ms, redo });
    const pause = () => { if (game !== g || !over.hidden) return; g.pause(); over.hidden = false; stage.inert = true; $('#resume').focus(); };
    const resume = () => { over.hidden = true; stage.inert = false; audio.unlock(); g.resume(); };
    stage.addEventListener('click', e => { if (e.target.closest('button, [data-hit]')) Brain.buzz(6); }); $('#pause').onclick = pause; $('#resume').onclick = resume; $('#quit').onclick = close; player.pause = pause; player.resume = () => over.hidden ? pause() : resume();
    if (document.hidden) pause();
    g.done.then(s => { if (tour !== mine) return; game = null; player.pause = player.resume = null; s.combo = combo.best; done(s); }, e => { if (e.name !== 'AbortError' && tour === mine) fail(e); });
  });
  const broke = (ex, e, kept) => { console.error(e); game = null; player.pause = player.resume = null; show(`<div class="card"><h1 id="ptitle">That round broke</h1><p>Something went wrong in ${esc(ex.name)}. ${kept ? 'Your lesson is saved.' : 'That exercise was not saved.'}</p><button type="button" class="go" data-close>Back to Sixfold</button></div>`); };

  /* How to play. New exercises wait for a tap; ones you know start by themselves after a breath. */
  const intro = (ex, { step = '', swap = false, auto = false } = {}) => new Promise(res => {
    const mine = tour, l = Math.round(stats.startLevel(ex.id)), first = !stats.of(ex.id).length, brief = !first; auto = auto && brief && !ex.audio && !calm() && !matchMedia('(prefers-reduced-motion: reduce)').matches; lock();
    show(`<div class="card intro"><button type="button" class="x" data-close aria-label="Close">×</button><div class="meet">${icon(ex, 'big')}${mascot(first ? 'happy' : 'cheer')}</div><p class="tag">${step || skillName(ex.skill)}${first ? ', new' : ''}</p><h1 id="ptitle">${esc(ex.name)}</h1>${brief ? `<p class="lead">${esc(ex.blurb)}</p>` : `<ol>${ex.how.map(h => `<li>${esc(h)}</li>`).join('')}</ol>`}
      <p class="hint">${first ? 'Two practice rounds first. They do not count.' : `Level ${l}: ${esc(ex.measure(l))}.`}${ex.keys && !auto ? `<span class="keys"> Keyboard: ${esc(ex.keys)}.</span>` : ''}${ex.audio ? ' Turn your sound on for this one.' : auto ? ' Starts by itself in a moment.' : ''}</p><div class="row"><button type="button" class="go ${auto ? 'fill' : ''}" id="begin">${first ? 'Try it' : 'Go'}</button>${swap ? '<button type="button" id="mute">Can’t listen now</button>' : ''}</div>${ex.audio ? '<div class="hear"><button type="button" data-hear>Test the sound</button></div>' : ''}</div>`);
    let left = false; const go = v => { if (left || tour !== mine) return; left = true; res(v); };
    $('#begin').onclick = () => { if (locked) return; audio.unlock(); if (ex.audio) audio.prime(); go('play'); }; if (swap) $('#mute').onclick = () => go('swap');
    $('#begin').focus();
    if (auto && !ex.audio) setTimeout(() => go('play'), Brain.testing ? 50 : 3000); else $('#begin').classList.remove('fill');
  });
  const tap = sel => new Promise(res => { lock(); const b = $(sel); b.focus(); b.addEventListener('click', () => { if (!locked) res(); }); });

  /* What was just earned, one screen at a time: the day, then quests, goal and badges, then any chest.
     Calm mode shows only the chest; its lesson result already sums up the rest. */
  let dayShown = ''; try { dayShown = localStorage.getItem('sixfold.dayShown') || ''; } catch { /* keep it in memory */ }
  const chestCard = button => `<div class="card party">${confetti()}${sym('chest', 'huge')}<h1 id="ptitle">${G.PAY.chest} gems</h1><p>${calm() ? 'Spend them on something for Wrinkle to wear.' : 'Spend them on a streak freeze, or on something for Wrinkle to wear.'}</p>${button}</div>`;
  const on = '<button type="button" class="go" id="on">Continue</button>';
  const rewards = async before => {
    const mine = tour, today = Brain.dayKey(), same = before.day === today, goal = store.settings.daily;
    if (!calm() && dayShown !== today && stats.days().has(today)) {
      dayShown = today; try { localStorage.setItem('sixfold.dayShown', today); } catch { /* fine */ }
      const n = stats.streak(); fx('reward');
      show(`<div class="card party">${sym('flame', 'huge')}<h1 id="ptitle">${n} day streak</h1>${weekRow()}<p>${n === 1 ? 'Come back tomorrow to make it two.' : 'Another day in the bank.'}</p>${on}</div>`); await tap('#on'); if (tour !== mine) return;
    }
    const qs = G.quests().filter(q => q.done && !(same && before.quests.includes(q.id))), bs = G.badges().filter(b => b.done && !before.badges.includes(b.id)), met = (same ? before.xp : 0) < goal && G.day().xp >= goal;
    if (!calm() && (qs.length || bs.length || met)) { fx('reward'); show(`<div class="card party">${mascot('cheer', 'huge')}<h1 id="ptitle">${bs.length ? (bs.length > 1 ? 'New badges' : 'New badge') : qs.length ? (qs.length > 1 ? 'Quests complete' : 'Quest complete') : 'Daily goal met'}</h1><ul class="won">${bs.map(b => `<li>${sym('cup')}<b>${b.name}</b><span>${b.how}</span></li>`).join('')}${qs.map(q => `<li>${sym('gem')}<b>${q.name}</b><span>+${G.PAY.quest} gems</span></li>`).join('')}${met ? `<li>${sym('bolt')}<b>Daily goal</b><span>${goal} XP reached</span></li>` : ''}</ul>${on}</div>`); await tap('#on'); if (tour !== mine) return; }
    const u = G.waiting()[0]; if (u !== undefined) { G.openChest(u); fx('chest'); show(chestCard(on)); await tap('#on'); }
  };
  const confetti = () => calm() ? '' : `<div class="confetti" aria-hidden="true">${Array.from({ length: 26 }, (_, i) => `<i style="left:${(i * 37) % 100}%;animation-delay:${(i * 13 % 10) / 14}s;--s:${i % 3}"></i>`).join('')}</div>`;
  /* Counts the XP up with a tick for each step. */
  const countUp = async to => { const el = $('[data-count]', player); if (!el || night() || matchMedia('(prefers-reduced-motion: reduce)').matches) return; const steps = Math.min(to, 10); await new Promise(r => setTimeout(r, 650)); for (let i = 1; i <= steps && el.isConnected; i++) { el.textContent = '+' + Math.round(to * i / steps); fx('count', i); await new Promise(r => setTimeout(r, 55)); } };

  /* The exercises that went up a level in these sessions. */
  const aim = s => Math.round(s.next ?? s.level);
  const gains = (ss, most) => { const up = ss.map(s => { const a = stats.of(s.ex), i = a.findIndex(x => x.id === s.id); return { ex: byId(s.ex), to: aim(s), from: i > 0 ? aim(a[i - 1]) : 99 }; }).filter(x => x.to > x.from).slice(0, most); return up.length ? `<ul class="gains">${up.map(x => `<li>${icon(x.ex)}<b>${esc(x.ex.name)}</b><span>Up to level ${x.to}</span></li>`).join('')}</ul>` : ''; };

  const STAGES = [{ name: 'Foundation', weeks: 'Weeks 1 to 4', news: 'From tomorrow each exercise has a stretch round: two levels above yours, and a miss costs nothing.' },
    { name: 'Build', weeks: 'Weeks 5 to 9', news: 'You are moving up to the Build stage: two stretch rounds in each exercise.' }, { name: 'Challenge', weeks: 'Weeks 10 to 13', news: 'You are moving up to the Challenge stage: three stretch rounds in each exercise.' }];
  /* At the end of each week: how far each exercise has come since its first session. */
  const recap = d => {
    const up = stats.gains(), end = d.n === P.DAYS - 1;
    return { title: end ? 'You did all 13 weeks' : `Week ${d.week + 1} is done`, body: `<p>${end ? `${P.DAYS} days of lessons. Tomorrow the program starts a second round at the levels you have reached.` : `Next week: ${unitName(d.week + 1)}.${[6, 27, 62].includes(d.n) ? ' ' + STAGES[G.stage(d.n + 1)].news : ''}`}</p>${up.by >= 0.3 ? `<p><b>Up ${up.by.toFixed(1)} levels on average</b> since you settled in.</p>` : ''}` };
  };

  /* The rounds that went wrong come back at the end, until each one is right. A new round of the same kind at the same level,
     because the first one has already shown its answer. After two more misses it eases, faster each time and faster still after 90 seconds, so a hard day does not drag on.
     Resolves with how many were fixed, or null if the player left. */
  const missed = ss => ss.flatMap(s => byId(s.ex) ? (s.miss || []).map(level => ({ ex: s.ex, level, tries: 0 })) : []);
  const again = async todo => {
    const mine = tour, began = performance.now(), all = todo.length, combo = { now: 0, best: 0, right: 0 }; let last = '', dropped = 0;
    while (todo.length) {
      const ex = byId(todo[0].ex), set = todo.filter(x => x.ex === ex.id), left = todo.length;
      if (last !== ex.id) {
        lock(); show(`<div class="card intro"><button type="button" class="x" data-close aria-label="Close">×</button><div class="meet">${icon(ex, 'big')}${mascot('happy')}</div><p class="tag">${plural(left, 'round')} left to fix</p><h1 id="ptitle">${last ? esc(ex.name) : 'Let’s fix the ones you missed'}</h1><p class="lead">${last ? '' : `<b>${esc(ex.name)}.</b> `}${esc(ex.blurb)}</p><div class="row"><button type="button" class="go" id="begin">Go</button>${ex.audio ? '<button type="button" id="mute">Can’t listen now</button>' : ''}</div></div>`);
        const go = await new Promise(res => { $('#begin').onclick = () => { if (locked) return; audio.unlock(); if (ex.audio) audio.prime(); res(true); }; if (ex.audio) $('#mute').onclick = () => { if (!locked) res(false); }; $('#begin').focus(); }); if (tour !== mine) return null;
        if (!go) { todo = todo.filter(x => x.ex !== ex.id); dropped += set.length; continue; }
      }
      last = ex.id; let out; try { out = await play(ex, { redo: set.map(x => x.level), bar: (all - left) / all, span: set.length / all, combo }); } catch (e) { broke(ex, e, true); return null; }
      if (tour !== mine) return null;
      todo = [...todo.filter(x => x.ex !== ex.id), ...set.filter((_, i) => !out.right[i]).map(x => ({ ...x, tries: x.tries + 1, level: Math.max(1, x.level - x.tries - (performance.now() - began > (Brain.testing ? 4500 : 90000) ? 4 : 0)) }))];
    }
    return all - dropped;
  };
  const fixedLine = n => n ? `<p class="badge">${sym('tick')}${n === 1 ? 'You fixed the one you missed' : `You fixed all ${n} you missed`}</p>` : '';

  /* Plays what is left of the current lesson, or only its next exercise. */
  const lesson = async (one = false) => {
    if (night() && !awake) one = true;
    openPlayer(); audio.unlock(); const mine = ++tour;
    // Another device's lesson may be on its way in: give it a moment, so nothing is played twice.
    if (Brain.syncing) { show('<div class="card party"><h1 id="ptitle">Getting your lesson</h1></div>'); await Promise.race([Brain.syncing, new Promise(r => setTimeout(r, 2000))]); if (tour !== mine) return; }
    const before = snapshot(), kept = G.parts(), combo = { now: 0, best: 0, right: 0 }, parts = [], day = Brain.dayKey(), bonus = G.today().done, today = P.day(G.today().n); let n = kept.length, mute = false, left = stats.plan();
    while (n < G.PARTS) {
      // A lesson that runs past midnight finishes with the exercises it began with.
      if (Brain.dayKey() === day) left = stats.plan();
      const done = [...kept, ...parts.map(p => p.s)].map(s => s.ex); let ex = left[0] || stats.plan()[0]; const other = ex.audio && stats.instead(ex, [...done, ...left.map(e => e.id)]), step = `Exercise ${n + 1} of ${G.PARTS}`;
      if (mute && other) ex = other;
      const go = await intro(ex, { step, swap: !!ex.audio && !!other, auto: true });
      if (go === 'swap') { mute = true; ex = other; if (await intro(ex, { step }) !== 'play') return; }
      if (tour !== mine) return;
      let s; try { s = await play(ex, { ms: Brain.lessonMs(), bar: n / G.PARTS, span: 1 / G.PARTS, combo }); } catch (e) { return broke(ex, e); }
      if (tour !== mine) return;
      parts.push({ s, ok: store.add(s) }); n++; left = left.slice(1); if (one) break;
    }
    const whole = n >= G.PARTS, best = Math.max(combo.best, ...kept.map(s => s.combo || 0)), saved = (whole ? store.log('lesson', { combo: best, day }) : true) && parts.every(p => p.ok);
    const played = [...(whole ? kept : []), ...parts.map(p => p.s)], xp = played.reduce((m, s) => m + G.xpOf(s), 0) + (whole ? G.lessonXp({ combo: best }) : 0);
    // Saved first, so leaving during the second tries loses nothing. They wait for the end of the lesson, and stay out of a wind-down.
    const misses = missed(played), fixed = whole && !(night() && !awake) ? await again(misses) : 0; if (fixed === null) return;
    if (night()) {
      show(`<div class="card party result">${mascot('sleepy', 'huge')}<h1 id="ptitle">${whole ? 'Today’s lesson is done' : 'That is enough for tonight'}</h1><p>${whole ? 'It is saved. Sleep well.' : 'It is saved. The rest can wait for morning.'}</p>${saved ? '' : unsaved}<button type="button" class="go" data-close>Good night</button><button type="button" data-breathe="5">Breathe for 5 minutes</button></div>`); lock(); $('.go', player).focus(); return;
    }
    fx(whole ? 'done' : 'reward'); const week = whole && !bonus && today.dow === 6 ? recap(today) : null, badge = calm() && G.badges().find(b => b.done && shows(b) && !before.badges.includes(b.id)), days = stats.days().size;
    show(`<div class="card party result">${whole ? confetti() : ''}${mascot('cheer', 'huge')}<h1 id="ptitle">${week ? week.title : !whole ? 'One done, and it counts' : bonus ? 'Bonus lesson complete' : `${today.title}: done`}</h1>${calm() ? weekRow() : ''}
      <dl class="loot" ${week ? 'hidden' : ''}><div>${sym('bolt')}<dt>XP</dt><dd data-count>+${xp}</dd></div>${whole ? `<div>${sym('gem')}<dt>Gems</dt><dd>+${calm() ? Math.max(G.PAY.lesson, G.gems() - before.gems) : G.PAY.lesson}</dd></div>` : `<div>${sym('star')}<dt>This lesson</dt><dd>${n} of ${G.PARTS}</dd></div>`}${calm() ? `<div>${sym('star')}<dt>${days === 1 ? 'Day' : 'Days'}</dt><dd>${days}</dd></div>` : `<div>${sym('flame')}<dt>Best run</dt><dd>${best}</dd></div>`}</dl>${badge ? `<p class="badge">${sym('cup')}New badge: ${badge.name}</p>` : ''}${week ? week.body : `${whole ? fixedLine(fixed) : misses.length ? `<p>${misses.length === 1 ? 'The one you missed comes' : `The ${misses.length} you missed come`} back at the end of the lesson.</p>` : ''}${gains(played, badge || fixed ? 2 : 3)}`}${saved ? '' : unsaved}${on}</div>`);
    countUp(xp); await tap('#on'); if (tour !== mine) return;
    await rewards(before); if (tour !== mine) return;
    const next = whole || bonus ? `Next lesson: ${P.day(G.today().total).title}.` : `Next in this lesson: ${esc(stats.plan()[0].name)}.`, stop = calm() || one;
    show(`<div class="card party">${mascot('happy', 'huge')}<h1 id="ptitle">${stop ? 'A good place to stop' : G.day().xp >= store.settings.daily ? 'Goal met. One more?' : 'Up for a bonus lesson?'}</h1><p class="tip"><b>Try it today</b>${today.tip}</p><p>${next}</p>
      ${stop ? `<button type="button" class="go" data-close>Done for now</button><button type="button" id="more">${whole ? 'Bonus lesson' : 'Keep going'}</button>` : '<button type="button" class="go" id="more">Bonus lesson</button><button type="button" data-close>That’s it for now</button>'}</div>`);
    const more = tap('#more'); if (stop) $('.go', player).focus(); await more; if (tour === mine) lesson(one && whole);
  };

  /* The check-in. Leaving the page restarts the part you were in. Nothing is saved until the end. */
  const checkin = async () => {
    openPlayer(); const mine = ++tour, still = () => tour === mine, memo = {}, before = G.checks(); let ctl = null;
    const card = (html, tag = '') => show(`<div class="card intro"><button type="button" class="x" data-close aria-label="Close">×</button>${tag ? `<p class="tag">${tag}</p>` : mascot('think', 'huge')}${html}</div>`);
    card(`<h1 id="ptitle">${before.length ? 'Time to check in' : 'Your starting point'}</h1><p>Five short parts, about 5 minutes. This is a measurement, not a lesson: it will not adapt, and some of it is meant to be hard. Find a quiet spot and do not write anything down.</p><button type="button" class="go" id="on">Begin</button>`);
    await tap('#on'); if (!still()) return;
    for (const [i, part] of CK.PARTS.entries()) {
      for (let again = false; ; again = true) {
        card(`<h1 id="ptitle">${part.name}</h1><p>${again ? 'That part was interrupted, so it starts over. ' : ''}${part.how}</p><button type="button" class="go" id="on">Start</button>${again ? '<button type="button" class="stop" data-close>Stop the check-in</button><p class="hint">Nothing is saved until the end.</p>' : ''}`, `Part ${i + 1} of ${CK.PARTS.length}`); player.pause = player.resume = null;
        await tap('#on'); if (!still()) return; audio.unlock();
        show(`<div class="table"><header><button type="button" class="x" id="quit" aria-label="Stop the check-in">×</button><div class="track" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${i * 20}"><i style="width:${i * 20}%"></i></div></header><h1 id="ptitle" class="hush">${part.name}</h1><div class="stage check"></div></div>`);
        ctl = new AbortController(); const c = ctl; player.pause = () => c.abort(); player.resume = () => c.abort(); $('#quit').onclick = () => c.abort();
        try { await part.run(CK.makeCtx($('.stage'), 1, c.signal, false), memo); if (!still()) return; if (!c.signal.aborted) break; }
        catch (e) { if (!still()) return; if (e.name !== 'AbortError') { player.pause = player.resume = null; console.error(e); show('<div class="card"><h1 id="ptitle">The check-in broke</h1><p>Something went wrong, and nothing was saved.</p><button type="button" class="go" data-close>Back to Sixfold</button></div>'); return; } }
        finally { c.abort(); }
      }
    }
    player.pause = player.resume = null; const r = CK.result(memo), ok = store.log('check', r), first = before[0]; fx('done');
    show(`<div class="card party result">${mascot('happy', 'huge')}<h1 id="ptitle">${first ? 'Check-in saved' : 'That is your starting point'}</h1><ul class="gains">${CK.MEASURES.map(m => `<li><b>${m.name}</b><span>${first ? `${first[m.id]}, now ` : ''}${r[m.id]}</span></li>`).join('')}</ul><p>${first ? 'First check-in next to today. One check-in can swing by chance, so look for changes that last.' : 'Not a grade. It is only here to compare with yourself in four weeks.'} You will find it under Progress.</p>${ok ? '' : unsaved}<button type="button" class="go" data-close>Done</button></div>`); lock(); $('.go', player).focus();
  };

  /* Calm breaks: a menu, answering a harsh thought, and three things that went well. */
  const calmMenu = () => {
    openPlayer(); tour++;
    show(`<div class="card party"><button type="button" class="x" data-close aria-label="Close">×</button>${mascot('sleepy', 'huge')}<h1 id="ptitle">Take a calm break</h1><div class="menu"><button type="button" data-breathe>${sym('wind')}<span>Breathe<small>Slow breaths, 1 to 5 minutes</small></span></button><button type="button" data-talk>${sym('eye')}<span>Talk back to a thought<small>Find a fairer answer, 2 minutes</small></span></button><button type="button" data-well>${sym('star')}<span>What went well<small>Three good things, 2 minutes</small></span></button></div></div>`); lock(); $('.menu button', player).focus();
  };
  const breakDone = async (mine, before, title, text) => {
    store.log('mind'); fx('done'); show(`<div class="card party">${mascot('happy', 'huge')}<h1 id="ptitle">${title}</h1><p>${text}</p><button type="button" class="go" id="on">Done</button></div>`);
    await tap('#on'); if (tour !== mine) return; if (!night()) await rewards(before); if (tour === mine) close();
  };
  const top = '<button type="button" class="x" data-close aria-label="Close">×</button>';
  const talk = async () => {
    openPlayer(); const mine = ++tour, before = snapshot();
    for (const [i, t] of Brain.mind.three(G.thoughts()).entries()) {
      show(`<div class="card talk">${top}<p class="tag">${i + 1} of 3</p><h1 id="ptitle">Someone thinks: “${t.thought}”</h1><p>Which answer is both kind and true?</p><div class="choices" style="--cols:1">${t.replies.map(x => `<button type="button" class="choice">${x}</button>`).join('')}</div><p class="why" role="status"></p><button type="button" class="go" id="on" hidden>Next</button></div>`); lock();
      const fair = $$('.choice', player).find(b => b.textContent === t.fair);
      await new Promise(done => $$('.choice', player).forEach(b => b.onclick = () => {
        if (locked) return; $$('.choice', player).forEach(x => x.disabled = true); fair.classList.add('right'); if (b === fair) fx('right');
        $('.why', player).textContent = (b === fair ? 'Yes. ' : 'The marked one is fairer. ') + t.why; $('#on').hidden = false; done();
      })); if (tour !== mine) return;
      await tap('#on'); if (tour !== mine) return;
    }
    show(`<div class="card talk">${top}<h1 id="ptitle">Got one of your own?</h1><p>Only if you want to. What you type is not saved.</p><label for="mine">The thought</label><textarea id="mine" rows="2"></textarea><p>Is it a fact, or a guess?</p><label for="reply">What would you tell a friend who thought this?</label><textarea id="reply" rows="2"></textarea><button type="button" class="go" id="on">Finish</button></div>`);
    await tap('#on'); if (tour === mine) breakDone(mine, before, 'Nicely done', 'A thought can feel true and still be a guess. You can always answer it.');
  };
  const well = async () => {
    openPlayer(); const mine = ++tour, before = snapshot();
    for (const [i, ask] of Brain.mind.WELL.entries()) {
      show(`<div class="card talk">${top}<p class="tag">${i + 1} of 3</p><h1 id="ptitle">${ask}</h1><p>Picture it for a moment. What helped it happen?</p><label for="mine">Write it down if you like. It is not saved.</label><textarea id="mine" rows="2"></textarea><button type="button" class="go" id="on">Got one</button></div>`);
      await tap('#on'); if (tour !== mine) return;
    }
    breakDone(mine, before, 'Three good things', night() ? 'Let one of them be the last thing you think about tonight.' : 'Keep one in mind and tell someone about it today.');
  };

  /* Slow breathing: in for four seconds, out for six, which is six breaths a minute. */
  const breathe = async (minutes = 0) => {
    openPlayer(); const mine = ++tour, still = () => tour === mine, before = snapshot();
    if (!minutes) {
      show(`<div class="card party"><button type="button" class="x" data-close aria-label="Close">×</button>${mascot('sleepy', 'huge')}<h1 id="ptitle">Breathe</h1><p>In for four seconds, out for six. If you feel light-headed, stop and breathe normally.</p><div class="row mins">${[1, 3, 5].map(m => `<button type="button" class="${m === 3 ? 'go' : ''}" data-min="${m}" aria-label="${plural(m, 'minute')}">${m} min</button>`).join('')}</div></div>`); $('[data-min="3"]', player).focus();
      minutes = await new Promise(res => $$('[data-min]', player).forEach(b => b.onclick = () => res(+b.dataset.min))); if (!still()) return;
    }
    const total = minutes * 6, unit = Brain.testing ? 10 : 1000, wait = s => new Promise(r => setTimeout(r, s * unit)); let n = 0;
    show(`<div class="air"><h1 id="ptitle" class="hush">Breathing</h1><div class="orb"><i></i><b role="status">Get comfortable</b></div><p class="left"></p><button type="button" id="stop">Stop here</button></div>`);
    let stop = false; $('#stop').onclick = () => { stop = true; end(); }; $('#stop').focus(); player.resume = () => $('#stop')?.click();
    let ended = false; const end = async () => {
      if (ended || !still()) return; ended = true; player.resume = null; if (n < 3) return close(); store.log('breathe');
      show(`<div class="card party">${mascot('sleepy', 'huge')}<h1 id="ptitle">${n >= total ? 'Nicely done' : 'That is fine too'}</h1><p>${night() ? 'Leave the screen here if you can, and let the rest of the evening be quiet.' : 'That counts as showing up today.'}</p><button type="button" class="go" id="on">Done</button></div>`);
      await tap('#on'); if (!still()) return; if (!night()) await rewards(before); if (still()) close();
    };
    const orb = $('.orb i'), word = $('.orb b'), left = $('.left'); await wait(2.5);
    while (n < total && !stop && still()) {
      left.textContent = `${plural(total - n, 'breath')} left`;
      for (const [text, s, size] of [['Breathe in', 4, 1], ['Breathe out', 6, 0.45]]) { if (stop || !still()) return; word.textContent = text; orb.style.transition = `transform ${s * unit}ms ease-in-out`; orb.style.transform = `scale(${size})`; fx('breath'); await wait(s); }
      n++;
    }
    end();
  };
  const unsaved = '<p class="hint">This browser would not save the result. Private browsing may be blocking storage.</p>';

  /* One full session of a chosen exercise. */
  const solo = async (ex, skip) => {
    openPlayer(); const mine = ++tour; from = ex.id; if (!skip) await intro(ex); if (tour !== mine) return;
    const past = stats.of(ex.id), top = Math.max(0, ...past.map(b => b.level)), before = snapshot(); let s;
    try { s = await play(ex); } catch (e) { return broke(ex, e); }
    if (tour !== mine) return; const saved = store.add(s), fixed = await again(missed([s])); if (fixed === null) return;
    show(`<div class="card party result">${mascot('cheer', 'huge')}<p class="tag">${esc(ex.name)}</p><h1 id="ptitle">${!past.length ? 'Your starting level is set' : s.level > top ? 'A new personal best' : 'Good training'}</h1>
      <dl class="loot"><div>${sym('bolt')}<dt>XP</dt><dd data-count>+${G.xpOf(s)}</dd></div><div>${sym('cup')}<dt>Level</dt><dd>${s.level.toFixed(1)}</dd></div><div>${sym('tick')}<dt>Correct</dt><dd>${Math.round(s.acc * 100)}%</dd></div></dl><p class="hint">Hardest cleared was level ${s.best}: ${esc(ex.measure(s.best))}.</p>${fixedLine(fixed)}${saved ? '' : unsaved}<button type="button" class="go" id="on">Continue</button><button type="button" id="again">Play again</button></div>`); fx('done'); countUp(G.xpOf(s));
    $('#again').onclick = async () => { if (!locked) { await rewards(before); if (tour === mine) solo(ex, true); } };
    await tap('#on'); if (tour !== mine) return; await rewards(before); if (tour === mine) close();
  };

  /* ---------- events ---------- */
  let noteTimer = 0;
  document.addEventListener('click', async e => {
    const t = e.target.closest('[data-play],[data-lesson],[data-one],[data-calm],[data-talk],[data-well],[data-breathe],[data-wear],[data-check],[data-chest],[data-close],[data-skill],[data-hear],#awake,#freeze,#copy,#restore,#reset'); if (!t) return;
    const note = m => { const n = $('#note'); n.textContent = m; clearTimeout(noteTimer); noteTimer = setTimeout(() => { if (n.isConnected) n.textContent = ''; }, 6000); };
    if (t.dataset.play) solo(byId(t.dataset.play));
    else if ('lesson' in t.dataset) lesson();
    else if ('one' in t.dataset) lesson(true);
    else if ('calm' in t.dataset) calmMenu();
    else if ('talk' in t.dataset) { if (!locked) talk(); }
    else if ('well' in t.dataset) { if (!locked) well(); }
    else if ('breathe' in t.dataset) { if (!locked) breathe(+t.dataset.breathe); }
    else if (t.dataset.wear) { const w = t.dataset.wear; if (!G.owned().includes(w)) { if (G.buyWear(w)) fx('reward'); } else store.set({ wear: store.settings.wear === w ? '' : w }); $(`[data-wear=${w}]`)?.focus(); }
    else if ('check' in t.dataset) checkin();
    else if ('hear' in t.dataset) hear(t.closest('.hear'), t.dataset.hear);
    else if (t.id === 'awake') { awake = true; render(); }
    else if (t.dataset.chest) { const u = +t.dataset.chest; if (G.chests().has('e-chest-' + u)) return; openPlayer(); tour++; audio.unlock(); G.openChest(u); fx('chest'); show(chestCard('<button type="button" class="go" data-close>Continue</button>')); lock(); $('.go', player).focus(); }
    else if (t.id === 'freeze') { if (!locked) { lock(); if (G.buyFreeze()) fx('reward'); ($('#freeze:enabled') || $('main .go')).focus({ preventScroll: true }); } }
    else if ('close' in t.dataset) { if (!locked) close(); }
    else if (t.dataset.skill) { e.preventDefault(); location.hash = 'exercises'; render(); $('#skill-' + t.dataset.skill).scrollIntoView(); }
    else if (t.id === 'copy') { const txt = store.export(); navigator.clipboard.writeText(txt).then(() => note('Backup copied. Paste it somewhere safe.'), () => { $('#back').open = true; $('#paste').value = txt; $('#paste').select(); note('Copying was blocked. The backup is in the box above: copy it from there.'); }); }
    else if (t.id === 'restore') {
      // Read the account first: a backup has to land on top of an erase made on another device, not under it.
      const text = $('#paste').value; t.disabled = true; await Promise.race([Brain.connect(), new Promise(ok => setTimeout(ok, 2000))]);
      const r = store.import(text), box = $('#paste'); if (!box) return; box.value = r.error ? text : ''; $('#restore').disabled = false; note(r.error || (r.added ? `Restored ${plural(r.added, 'record')}.` : 'Everything in that backup is already here.')); }
    else if (t.id === 'reset') { if (t.dataset.sure) { store.reset(); note('All progress erased.'); } else { t.dataset.sure = 1; t.textContent = 'Erase all lessons and levels? Tap again'; setTimeout(() => { if (t.isConnected) { delete t.dataset.sure; t.textContent = 'Erase all progress'; } }, 4000); } }
  });
  document.addEventListener('change', e => { const t = e.target; if (t.id === 'daily') store.set({ daily: +t.value }); if (t.id === 'length') store.set({ length: t.value }); if (t.id === 'evening') store.set({ evening: +t.value }); if (['sound', 'haptics', 'calm', 'focus', 'listen'].includes(t.id)) { store.set({ [t.id]: t.checked }); if (t.checked) { audio.unlock(); fx('right'); } } });
  /* Every button outside a round ticks softly. Answers have their own sounds. */
  /* Phones only wake sound from a finished tap, not from the first touch. */
  document.addEventListener('click', () => audio.unlock(), true);
  document.addEventListener('pointerdown', e => { if (e.target.closest('button:enabled, nav a, a.go') && !e.target.closest('.stage')) { audio.unlock(); fx('tap'); } });
  document.addEventListener('keydown', e => {
    if (player.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); if (player.resume) player.resume(); else if (!locked) close(); }
  });
  /* The day, or the evening, may have started while this sat open. */
  const freshen = () => { if (document.hidden || !player.hidden) return; if (moment() !== shownFor) render(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (player.pause) player.pause(); } else { freshen(); if (player.hidden) Brain.refresh(); } });
  setInterval(freshen, 30000);
  addEventListener('hashchange', () => { if (!player.hidden) close(); else render(); scrollTo(0, 0); });
  store.onChange(() => { if (player.hidden) render(); });
  render(); Brain.connect();
})();
