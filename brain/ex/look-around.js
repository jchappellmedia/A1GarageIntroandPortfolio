/* Attention: take in a whole everyday scene, then answer one question about it that could not be guessed in advance. */
(() => {
  const { lerp, geo, pick, int, rand, sample, shuffle } = Brain.util;
  /* `n` counts everything worth noticing: the way out, the people and things, and (from five up) one group of lamps or birds. */
  const spec = l => { const n = Math.round(lerp(l, 3, 10)), group = n > 4; return { n, group, slots: n - 1 - group, ms: geo(l, 9000, 3500), opts: l < 6 ? 3 : 4, area: l > 9, walk: l > 7 }; };
  document.head.insertAdjacentHTML('beforeend', `<style>
.ex-look-around .say{min-height:3em;display:grid;place-items:center;text-wrap:balance;line-height:1.4;max-width:560px}
.ex-look-around .view{position:relative;flex:1 1 0;min-height:110px;max-height:640px;width:100%}.ex-look-around .view svg{position:absolute;inset:0;width:100%;height:100%}
.ex-look-around .view .cover{left:50%;translate:-50%;max-width:560px;border-radius:18px}
.ex-look-around .choices{gap:10px}.ex-look-around .choice{min-height:54px;padding:5px 12px;line-height:1.2}
.ex-look-around .area{display:flex;align-items:center;justify-content:center;gap:9px}.ex-look-around .area svg{width:30px;height:30px;flex:none}
@media(max-width:480px){.ex-look-around.stage{gap:10px}.ex-look-around .choice{font-size:17px;min-height:50px}.ex-look-around .choices{gap:9px 8px}.ex-look-around .choice kbd{top:1px;right:5px;font-size:12px}}</style>`);

  /* ---------- the picture: 360 by 400, a back wall down to y = 140 and three rows of three places in front of it ---------- */
  const W = 360, H = 400, COLS = [62, 180, 298], ROWS = [194, 290, 387], SIZE = [.92, .98, 1.04], WALL = 142;
  const INK = '#3a1226', PLUM = '#8a1440', CORAL = '#f0705c', GOLD = '#f5b52e', COBALT = '#2b44d6', CREAM = '#fff6ec', GREEN = '#2f8a62', WOOD = '#a8623c';
  const line = (d, c = INK, w = 2, more = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
  const fill = (d, c, more = '') => `<path d="${d}" fill="${c}" ${more}/>`;
  const box = (x, y, w, h, c, r = 0, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" ${more}/>`;
  const dot = (x, y, r, c, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${more}/>`;
  const oval = (x, y, a, b, c, more = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c}" ${more}/>`;
  const at = (x, y, s, body) => `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;
  const DEFS = `<defs><clipPath id="la-frame"><rect width="${W}" height="${H}" rx="20"/></clipPath>
    <pattern id="la-stripe" width="10" height="9" patternUnits="userSpaceOnUse"><rect width="10" height="9" fill="#d3262f"/><rect width="10" height="3.6" fill="#fff"/></pattern>
    <pattern id="la-check" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="#23875a"/><path d="M0 2H9M2 0V9" stroke="#d6f2dc" stroke-width="1.8"/><path d="M0 6.500H9M6.500 0V9" stroke="#0d4f33" stroke-width="1.4"/></pattern>
    <pattern id="la-dots" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#7a34b0"/><circle cx="2" cy="2" r="1.500" fill="#fff"/><circle cx="6" cy="6" r="1.500" fill="#fff"/></pattern></defs>`;

  /* ---------- people: feet at 0,0, about 92 tall, facing right ---------- */
  const SKIN = ['#fbdcc8', '#f1c5a3', '#dea57a', '#c48a5e', '#a06a45', '#7f4e34', '#5f3a2a'];
  const TORSO = 'M-14-57Q-13-63-5-64H5Q13-63 14-57L14-31H-14Z', LONG = 'M-14-57Q-13-63-5-64H5Q13-63 14-57L19-13Q0-8-19-13Z';
  /* Every outfit pairs a color with a cut or a pattern, so it can be told apart without the color. `legs` null means bare. */
  const OUTFITS = {
    sweater: { name: 'striped red sweater', arm: 'url(#la-stripe)', legs: '#33406e', shoe: INK, top: () => fill(TORSO, 'url(#la-stripe)') + box(-14, -34, 28, 4, '#a81a22', 2) },
    raincoat: { name: 'yellow raincoat', arm: '#f2ab12', legs: '#33406e', shoe: '#d3262f', top: () => fill('M-11-60Q0-50 11-60L13-68H-13Z', '#d18d00') + fill(LONG, '#ffc42b') + line('M0-58V-12', '#c98500', 1.8) + [-50, -40, -30, -20].map(y => dot(4, y, 1.7, INK)).join('') + line('M-13-28h7M8-28h7', '#c98500', 2.2) },
    overalls: { name: 'blue overalls', arm: '#fff', legs: '#2747d8', shoe: '#7a3b22', top: () => fill(TORSO, '#fff') + fill('M-14-38Q-9-40-9-52H9Q9-40 14-38V-28H-14Z', '#2747d8') + line('M-8-51L-10-62M8-51L10-62', '#2747d8', 4) + box(-5, -48, 10, 8, '#1c33a8', 1.5) + dot(-7, -50, 1.8, GOLD) + dot(7, -50, 1.8, GOLD) },
    dress: { name: 'dotted purple dress', arm: '#7a34b0', legs: null, shoe: '#d3262f', top: () => fill('M-13-57Q-12-63-5-64H5Q12-63 13-57L10-42 21-15Q0-8-21-15L-10-42Z', 'url(#la-dots)') + line('M-10-42Q0-39 10-42', GOLD, 3) },
    shirt: { name: 'green checked shirt', arm: 'url(#la-check)', legs: '#d9b98c', shoe: '#7a3b22', top: () => fill(TORSO, 'url(#la-check)') + fill('M-7-64L0-56 7-64 9-59 3-53 0-56-3-53-9-59Z', '#e9f8ec') + line('M0-56V-31', '#0d4f33', 1.4) },
    apron: { name: 'white apron', arm: '#54203c', legs: '#54203c', shoe: INK, top: () => fill(TORSO, '#54203c') + line('M-7-56L-4-64M7-56L4-64', '#fff', 3) + fill('M-8-57H8L10-43 14-41V-13Q0-9-14-13V-41L-10-43Z', '#fff') + line('M-14-40H14', '#c9b8c4', 1.8) + line('M-7-33V-24H7V-33Z', '#c9b8c4', 1.8) },
    suit: { name: 'gray suit', arm: '#7d828f', legs: '#6c717e', shoe: INK, top: () => fill(TORSO, '#7d828f') + fill('M-6-64H6L0-44Z', '#fff') + fill('M-2-62H2L3-49 0-45-3-49Z', '#d3262f') + line('M-6-64L0-44 6-64M0-44V-31', '#565b67', 2) },
    coat: { name: 'long brown coat', arm: '#85502d', legs: '#33406e', shoe: INK, top: () => fill(LONG, '#96592f') + fill('M-7-64L0-48 7-64 12-58 2-42-2-42-12-58Z', '#6f3f1f') + line('M0-42V-12', '#6f3f1f', 2) + box(-16, -36, 32, 5, '#5b3116', 1) + box(-4, -37, 8, 7, GOLD, 1.5) },
  };
  const CAP = 'M-12-75C-15-94 15-94 12-75C11-81 8-85 2-85S-8-84-12-75Z';
  const HAIR = {                                                   // [behind the head, in front of it]
    short: c => ['', fill(CAP, c)], bob: c => [box(-15, -90, 29, 27, c, 11), fill(CAP, c)], long: c => [fill('M-14-80Q-14-92 0-92T14-80L15-55Q8-51 4-56H-6Q-12-50-18-54Z', c), fill(CAP, c)],
    afro: c => [dot(-1, -82, 18, c), fill('M-12-76C-13-90 13-90 12-76Q7-85 0-85T-12-76Z', c)], bun: c => [dot(-4, -95, 6.5, c), fill(CAP, c)],
    pony: c => [fill('M-9-88C-26-90-26-70-22-60C-18-58-16-64-16-72Z', c), fill(CAP, c)],
    curls: c => ['', [[-11, -80, 5], [-9, -87, 6], [-2, -91, 6], [6, -89, 6], [11, -83, 5]].map(b => dot(...b, c)).join('')],
    bald: () => ['', line('M-5-86Q-1-88 3-87', '#fff', 2, 'opacity=".45"')],
  };
  const HATS = [
    c => fill('M-13-80C-14-98 14-98 13-80Z', c) + box(-14, -84, 28, 6, '#fff', 3) + dot(0, -96, 4, '#fff'),
    c => fill('M-12-81C-13-96 11-97 12-81Z', c) + fill('M8-85Q22-84 23-79L10-80Z', INK) + dot(0, -93, 1.8, INK),
    c => oval(0, -82, 22, 5, '#e8c078') + fill('M-11-83C-11-98 11-98 11-83Q0-79-11-83Z', '#f3d79a') + line('M-11-85Q0-81 11-85', c, 4),
  ];
  const leg = (x, p) => { const o = OUTFITS[p.wear]; return `<g class="leg">${line(`M${x}-30V-4`, o.legs || p.skin, o.legs ? 10 : 7)}${fill(`M${x - 5}-1V-5Q${x + 3}-8 ${x + 9}-2V0H${x - 5}Z`, o.shoe)}</g>`; };
  /* A bent arm: shoulder, elbow, hand. */
  const arm = (p, x, h) => { const o = OUTFITS[p.wear], ex = (x + h[0]) / 2 + (x < 0 ? -4 : 3), ey = Math.max(-57, h[1]) / 2 - 24, d = `M${x}-56Q${ex} ${ey} ${h[0]} ${h[1]}`; return (o.arm === '#fff' ? line(d, '#b9b3c9', 9.4) : '') + line(d, o.arm, 8); };                                            // the hand is drawn later, over whatever it holds
  const DOG = at(48, 0, 1, fill('M-19-18Q-20-25-12-25H8L14-32Q20-38 25-31L31-27Q32-21 24-21L17-15 16-1H11L9-11H-9L-11-1H-16Z', '#c9793f') + fill('M14-32Q9-30 10-20 16-19 18-29Z', '#7a3b22') + dot(22, -28, 1.5, INK) + dot(31, -26, 2, INK) + `<g class="tail">${line('M-17-22Q-25-27-25-34', '#c9793f', 4.5)}</g>` + line('M9-24L16-19', '#d3262f', 4));
  const FLOWER = (x, y, c) => [0, 72, 144, 216, 288].map(a => dot(+(x + 3.3 * Math.cos(a / 57.3)).toFixed(1), +(y + 3.3 * Math.sin(a / 57.3)).toFixed(1), 2.7, c)).join('') + dot(x, y, 2, c === GOLD ? '#fff' : GOLD);
  const apple = (x, y, r = 5) => dot(x, y, r, '#d3262f') + line(`M${x} ${y - r}l2-3`, GREEN, 1.8);
  /* What people hold. `hand` places the near hand, `both` the far one too; `first` is drawn behind the near arm; `next` is what the object says they are about to do. */
  const PROPS = {
    tray: { name: 'A tray of drinks', the: 'the tray', next: 'Serve the drinks', hand: [25, -46], art: oval(28, -51, 19, 4.5, '#c98500') + oval(28, -52.5, 19, 4, GOLD) + box(16, -68, 9, 15, CORAL, 2) + box(30, -68, 9, 15, '#8fb4ff', 2) + line('M22-68l4-7M36-68l4-7', '#fff', 2) },
    mug: { name: 'A cup of coffee', the: 'the cup of coffee', next: 'Take a sip', hand: [22, -47], art: line('M34-54q8 0 6 6t-8 3', '#fff', 3) + fill('M17-59H35L33-42Q26-39 19-42Z', '#fff', `stroke="${PLUM}" stroke-width="1.500"`) + box(17.5, -54, 17, 5, CORAL) + line('M22-63q-3-4 0-8M30-63q-3-4 0-8', '#a08c9a', 2) },
    broom: { name: 'A broom', first: true, the: 'the broom', next: 'Sweep up', hand: [22, -46], art: line('M23-78L27-16', '#7a4a2a', 4) + fill('M19-18L35-19 40-1Q28 2 15 0Z', GOLD) + line('M18-13L37-14', PLUM, 3) + line('M23-9l-1 8M30-9l2 8', '#c98500', 1.5) },
    book: { name: 'A book', the: 'the book', next: 'Turn a page', hand: [28, -46], both: [4, -45], art: fill('M16-46L-2-51V-69L16-63 34-69V-51Z', COBALT) + fill('M16-49L1-54V-70Q10-70 16-64 22-70 31-70V-54Z', '#fff') + line('M16-64V-50M5-64l7 2M5-59l7 2M27-64l-7 2M27-59l-7 2', '#8b93c9', 1.4) },
    phone: { name: 'A phone', the: 'the phone', next: 'Say goodbye and hang up', hand: [16, -70], art: `<rect x="11" y="-85" width="9" height="19" rx="2.500" fill="${INK}" stroke="#fff" stroke-width="1.200" transform="rotate(10 15 -76)"/>` + line('M26-86q4 6 1 12M32-89q6 9 2 18', PLUM, 2.4) },
    flowers: { name: 'A bunch of flowers', the: 'the flowers', next: 'Give someone the flowers', hand: [24, -44], art: line('M24-38L20-62M24-38L28-64M24-38L36-60', GREEN, 2.4) + fill('M15-56L38-58 27-34H22Z', '#cfe0ff') + line('M20-46L32-47', PLUM, 2.4) + FLOWER(16, -62, CORAL) + FLOWER(26, -68, GOLD) + FLOWER(36, -63, '#fff') + FLOWER(25, -59, '#e0528a') },
    cake: { name: 'A birthday cake', the: 'the cake', next: 'Share out the cake', hand: [30, -42], both: [6, -41], art: oval(18, -46, 20, 4, '#cfd6f5') + box(3, -61, 30, 15, '#ffb7a8', 3) + fill('M3-58Q3-63 8-63H28Q33-63 33-58Q30-53 28-57 24-51 21-57 17-51 14-57 10-51 8-57 5-53 3-58Z', '#fff') + [10, 18, 26].map(x => line(`M${x}-64v-7`, COBALT, 2.6) + oval(x, -75, 2, 3.2, GOLD)).join('') },
    can: { name: 'A watering can', first: true, the: 'the watering can', next: 'Water the plants', hand: [22, -40], art: line('M15-31Q22-49 32-31', '#1c33a8', 3.4) + fill('M14-33H34L36-12H12Z', '#4a66ee') + fill('M34-19L46-33 49-30 36-12Z', '#4a66ee') + line('M44-36l8 7', '#1c33a8', 4) + line('M13-24H35', '#9fb0ff', 2.4) },
    guitar: { name: 'A guitar', the: 'the guitar', next: 'Play a song', hand: [28, -55], both: [-1, -36], art: line('M8-40L38-61', '#5b3116', 5) + box(-3, -4, 11, 8, '#5b3116', 2, 'transform="translate(36 -62) rotate(-35)"') + dot(-5, -33, 11, '#e08a34') + dot(6, -41, 8, '#e08a34') + dot(2, -38, 3.6, INK) + line('M-8-31L36-60', '#fff', 1) },
    dog: { name: 'A dog on a leash', the: 'the dog', next: 'Walk the dog', hand: [21, -38], wide: 34, art: line('M21-38Q38-34 62-22', '#d3262f', 2.2) + DOG },
    kite: { name: 'A kite', the: 'the kite', next: 'Fly the kite', hand: [22, -48], art: line('M31-46Q22-34 31-25T28-8', INK, 1.6) + fill('M26-31l-6-3v7zM26-31l6-4v7zM31-17l-6-2v6zM31-17l6-3v6z', GOLD) + fill('M34-88L50-68 31-46 16-66Z', CORAL) + fill('M34-88L50-68 33-67ZM31-46L16-66 33-67Z', COBALT) + line('M34-88L31-46M16-66L50-68', '#fff', 1.6) },
    umbrella: { name: 'An open umbrella', first: true, the: 'the umbrella', next: 'Head out into the rain', hand: [20, -54], art: line('M20-46Q19-39 14-43M20-46V-108', INK, 2.6) + fill('M-12-88C-10-116 50-116 52-88Q46-94 41-88 36-94 31-88 26-94 20-88 14-94 9-88 4-94-1-88-7-94-12-88Z', COBALT) + fill('M9-88Q9-104 20-109 31-104 31-88 26-94 20-88 14-94 9-88Z', '#fff') + line('M20-109v-5', INK, 2.6) },
    cone: { name: 'An ice cream', the: 'the ice cream', next: 'Finish the ice cream', hand: [24, -46], art: fill('M17-59H33L25-37Z', '#dd9a4c') + line('M20-57l8 11M30-57l-8 11', '#a8623c', 1.3) + dot(20, -63, 7, '#ffb3c4') + dot(30, -63, 7, '#fff3d6', 'stroke="#e3c896" stroke-width="1"') + dot(25, -72, 7, '#8a4a2c') },
    camera: { name: 'A camera', the: 'the camera', next: 'Take a photo', hand: [29, -61], both: [8, -60], art: box(6, -74, 26, 18, INK, 3.5) + box(12, -78, 10, 6, INK, 2) + box(6, -69, 26, 3.5, CORAL) + dot(20, -65, 7, '#fff') + dot(20, -65, 5, '#5a78ff') + dot(18, -67, 1.6, '#fff') },
    ball: { name: 'A beach ball', the: 'the beach ball', next: 'Throw the ball', hand: [22, -43], art: dot(28, -58, 14, '#fff') + fill('M28-72Q16-66 16-52Q22-62 28-58ZM28-72Q42-70 42-56Q36-64 28-58Z', CORAL) + fill('M28-58Q22-50 27-44Q40-46 42-56 34-60 28-58Z', COBALT) + dot(28, -58, 14, 'none', `stroke="${INK}" stroke-width="1.400"`) },
    balloon: { name: 'A balloon', first: true, the: 'the balloon', hand: [21, -48], art: line('M21-46Q30-58 25-74', INK, 1.6) + oval(26, -90, 13, 16, '#e0356b') + fill('M26-75l-4 6h8Z', '#e0356b') + line('M19-97q2-5 6-5', '#fff', 2.6) },
    suitcase: { name: 'A suitcase', first: true, the: 'the suitcase', next: 'Lift the suitcase on board', hand: [23, -40], art: line('M17-30V-41H31V-30', INK, 3) + box(8, -32, 32, 29, GOLD, 4) + box(8, -25, 32, 4, PLUM) + box(8, -12, 32, 4, PLUM) + dot(14, -1.5, 2.5, INK) + dot(34, -1.5, 2.5, INK) },
    map: { name: 'A map', the: 'the map', next: 'Check the way', hand: [33, -50], both: [2, -50], art: fill('M0-68L12-63 24-68 36-63V-42L24-47 12-42 0-47Z', '#fff6d8', `stroke="${INK}" stroke-width="1.300"`) + fill('M0-60L12-55V-42L0-47Z', '#a6dcb8') + fill('M24-68L36-63V-54L24-59Z', '#a9c1ff') + line('M12-63V-42M24-68V-47', '#c9a877', 1.2) + line('M5-52Q12-62 18-53T30-54', '#d3262f', 2, 'stroke-dasharray="1 4"') + line('M28-56l4 4m0-4l-4 4', '#d3262f', 2) },
    apples: { name: 'A basket of apples', the: 'the apples', next: 'Take the apples home', hand: [25, -48], art: line('M12-30Q25-62 38-30', '#7a4a2a', 3) + apple(18, -33) + apple(26, -36) + apple(33, -33) + fill('M9-31H41L36-13H14Z', '#d99a55') + line('M11-25H39M13-19H37M19-31l2 18M31-31l-2 18', '#9b6229', 1.5) },
    stack: { name: 'A pile of books', the: 'the pile of books', next: 'Put the books on a shelf', hand: [30, -42], both: [6, -41], art: box(3, -49, 32, 7, PLUM, 1.5) + box(5, -56, 28, 7, GOLD, 1.5) + box(2, -63, 31, 7, COBALT, 1.5) + box(6, -70, 26, 7, CORAL, 1.5) + line('M30-49v7M28-56v7M28-63v7M27-70v7', '#fff', 2) },
  };
  const drawPerson = p => {
    const o = OUTFITS[p.wear], a = PROPS[p.prop], [back, front] = HAIR[p.hair](p.tone), hand = a.hand;
    return `${oval(0, 0, 22, 5, '#2b0f1c', 'opacity=".18"')}<g class="sway">${p.hat ? (p.hair === 'afro' ? '' : back) : back}${a.both ? '' : arm(p, -12, [-19, -33]) + dot(-19, -33, 4.6, p.skin)}${leg(-6, p)}${leg(6, p)}${box(-4, -68, 8, 9, p.skin, 3)}${o.top()}
      ${oval(-11, -75, 2.6, 3.6, p.skin)}${oval(0.5, -76, 11.8, 13, p.skin)}${p.beard ? fill('M-11-74C-11-60 12-60 12.500-74Q8-70 4-71T-4-70Q-9-70-11-74Z', p.tone) : ''}
      ${dot(1, -77, 1.7, INK)}${dot(8.5, -77, 1.7, INK)}${line('M1.500-70.500Q5-67.500 8-70.500', p.beard ? '#fff' : INK, 1.7)}${p.beard ? '' : dot(-3, -72.5, 2.4, '#e2473f', 'opacity=".28"') + dot(10, -72.5, 1.8, '#e2473f', 'opacity=".28"')}
      ${front}${p.glasses ? `<g fill="none" stroke="${INK}" stroke-width="1.300"><circle cx="0.500" cy="-77" r="4"/><circle cx="9" cy="-77" r="3.600"/></g>` : ''}${p.hat ? HATS[p.hat.kind](p.hat.color) : ''}
      ${a.both ? arm(p, -11, a.both) : ''}${a.first ? a.art : ''}${arm(p, 12, hand)}${a.first ? '' : a.art}${dot(hand[0], hand[1], 4.6, p.skin)}${a.both ? dot(a.both[0], a.both[1], 4.6, p.skin) : ''}</g>`;
  };

  /* ---------- things: base at 0,0. [name, half width, height, drawing] ---------- */
  const wheel = x => dot(x, -16, 15, 'none', `stroke="${INK}" stroke-width="3"`) + line(`M${x - 14}-16h28M${x}-30v28M${x - 10}-26l20 20M${x + 10}-26l-20 20`, '#a9a2b8', 1) + dot(x, -16, 2.6, INK);
  const THINGS = {
    table: ['round table', 44, 62, line('M-37-52V-30M-37-28H-19M-36-28V-2M-20-28V-2M37-52V-30M37-28H19M36-28V-2M20-28V-2', '#7a3b22', 4) + line('M0-34V-4M-13-1Q0-8 13-1', INK, 5) + oval(0, -36, 30, 9, '#c94a3a') + oval(0, -39, 30, 9, CORAL) + fill('M-9-52H1L0-41Q-4-39-8-41Z', '#fff') + line('M1-50q6 0 3 5l-4 1', '#fff', 2) + oval(14, -40, 9, 3, '#fff') + fill('M7-41Q14-53 21-41Z', '#c98a4a')],
    plant: ['potted plant', 30, 84, [-58, -30, 0, 30, 58].map((a, i) => `<g transform="translate(0 -28) rotate(${a})">${fill('M0 0C-15-18-12-44 0-54C12-44 15-18 0 0Z', i % 2 ? '#2f8a62' : '#45a878') + line('M0-4V-44', '#1f6446', 1.5)}</g>`).join('') + fill('M-19-30H19L14 0H-14Z', PLUM) + box(-22, -34, 44, 8, '#a92758', 3) + line('M-14-15l7-6 7 6 7-6 7 6', '#ffb7a8', 2)],
    rack: ['coat rack', 30, 96, line('M0-92V-4M-16 0L0-12 16 0M-18-82Q-14-74 0-74T18-82', '#7a3b22', 5) + dot(0, -94, 4, '#7a3b22') + fill('M-24-76Q-16-84-8-76L-5-34H-28Z', '#33406e') + line('M-16-78V-36', '#6b7ac0', 2) + line('M16-78Q13-58 17-40M22-78Q24-60 22-44', CORAL, 6) + line('M14-46h6M20-50h5', '#fff', 2.4)],
    cat: ['sleeping cat', 38, 38, oval(0, -8, 36, 10, '#a92758') + oval(0, -12, 34, 9, '#e0528a') + fill('M-24-15C-24-38 10-42 22-26Q28-14 16-12H-18Q-24-12-24-15Z', '#e9913c') + line('M-8-34l2 8M1-35l1 8M10-33l-1 7', '#b7611a', 3) + dot(-15, -20, 10, '#e9913c') + fill('M-24-24L-23-35-15-29ZM-13-30L-6-35-6-23Z', '#e9913c') + line('M-20-20q2 2 4 0M-13-20q2 2 4 0M-15-15.500h1', INK, 1.7) + line('M22-20Q28-8 8-9', '#b7611a', 6)],
    menu: ['chalkboard menu', 28, 72, line('M-20 0L-15-64M20 0L15-64', '#7a3b22', 5) + box(-24, -70, 48, 58, '#a8623c', 4) + box(-19, -65, 38, 48, '#2c3a45', 2) + line('M-11-57H11', GOLD, 3.4) + line('M-13-46H4M-13-37H1M-13-28H5M10-46h3M10-37h3M10-28h3', '#fff', 2.2)],
    bench: ['bench', 46, 50, line('M-34-4V-44M34-4V-44M-40-4V-22M40-4V-22', INK, 5) + box(-45, -48, 90, 8, '#cf7a45', 3) + box(-45, -37, 90, 8, '#cf7a45', 3) + box(-47, -25, 94, 8, '#b4602f', 3) + line('M-46-3h12M34-3h12', INK, 5)],
    bicycle: ['bicycle', 46, 56, wheel(-28) + wheel(28) + line('M-28-16L-14-40 14-42 0-16H-28M0-16L-16-46M28-16L12-48', '#d3262f', 4) + line('M-23-48h12', INK, 5) + line('M12-48l-4-6h9', INK, 3.4) + dot(0, -16, 4.5, GOLD) + box(16, -52, 20, 13, '#d99a55', 2) + line('M16-46h20M22-52v13M30-52v13', '#9b6229', 1.3)],
    fountain: ['fountain', 46, 84, line('M0-74Q-20-86-23-54M0-74Q20-86 23-54M0-74Q-9-84-11-56M0-74Q9-84 11-56', '#6f97ff', 3.6) + fill('M-7-52H7L10-14H-10Z', '#b7a5bd') + fill('M-28-54H28Q24-42 0-42T-28-54Z', '#cfc0d4') + oval(0, -54, 28, 6, '#8fb4ff') + fill('M-44-20H44L38 0H-38Z', '#b7a5bd') + oval(0, -20, 45, 9, '#d9cbdd') + oval(0, -20, 38, 6, '#8fb4ff') + line('M-20-20h10M10-18h12', '#fff', 2)],
    picnic: ['picnic basket', 44, 46, fill('M-30-15H32L45 0H-45Z', '#fff') + fill('M-30-15h12l-7 15h-14zM-6-15H7L9 0H-9ZM19-15h13L45 0H27Z', '#e8604c') + line('M-20-24Q-3-56 14-24', '#7a4a2a', 4) + fill('M-23-28H17L13-5H-19Z', '#d99a55') + line('M-21-20H15M-20-12H14M-12-28l2 23M6-28l-2 23', '#9b6229', 1.7) + box(-25, -31, 44, 6, '#b97a38', 3) + apple(28, -10, 5.5)],
    lamp: ['lamp post', 16, 100, line('M0-4V-74', INK, 5) + box(-10, -7, 20, 7, INK, 2) + box(-6, -14, 12, 8, INK, 2) + dot(0, -84, 17, GOLD, 'opacity=".3"') + fill('M-9-92H9L6-74H-6Z', '#ffe08a', `stroke="${INK}" stroke-width="2.500"`) + fill('M-12-92Q0-104 12-92Z', INK)],
    clock: ['station clock', 24, 100, line('M0-4V-58', INK, 6) + box(-12, -7, 24, 7, INK, 2) + dot(0, -76, 21, INK) + dot(0, -76, 17, '#fff') + line('M0-90v2M0-64v2M-14-76h2M12-76h2', INK, 2) + line('M0-76V-86M0-76L8-71', PLUM, 3) + dot(0, -76, 2.2, PLUM)],
    cart: ['luggage cart', 44, 72, line('M-34-8V-62H-42', INK, 4) + box(-37, -12, 76, 6, '#c98500', 2) + dot(-26, -4, 5, INK) + dot(28, -4, 5, INK) + box(-28, -36, 36, 24, PLUM, 4) + line('M-20-36v24M0-36v24', '#ffb7a8', 3) + box(12, -32, 24, 20, COBALT, 4) + line('M19-33v-5h10v5', '#1c33a8', 3) + box(-22, -56, 28, 20, '#2f9d86', 4) + line('M-22-46H6', '#c3f0e4', 3)],
    ticket: ['ticket machine', 24, 84, box(-23, -82, 46, 82, '#e8604c', 6) + box(-23, -8, 46, 8, PLUM, 3) + box(-16, -74, 32, 22, '#dfe7ff', 3) + line('M-10-67H6M-10-60H0', COBALT, 2.6) + [-10, 0, 10].flatMap(x => [-43, -34].map(y => dot(x, y, 3, '#fff'))).join('') + box(-13, -25, 26, 6, INK, 2) + fill('M-7-22H7V-10H-7Z', '#ffe08a') + line('M-4-16h8', PLUM, 1.6)],
    fruit: ['fruit stand', 46, 90, line('M-38-2V-70M38-2V-70', '#7a3b22', 4.5) + box(-44, -32, 88, 28, '#c98a4a', 3) + line('M-44-18h88', '#9b6229', 2) + [-34, -23, -12].map(x => apple(x, -35, 6)).join('') + [2, 11, 6].map((x, i) => dot(x, i === 2 ? -43 : -35, 5.5, '#f28c1b')).join('') + line('M22-34Q32-32 36-44M26-33Q36-33 40-42', GOLD, 5) + fill('M-42-88H42L48-68H-48Z', '#fff') + [0, 2, 4].map(i => fill(`M${-42 + i * 16.8}-88h16.800L${-28.8 + i * 19.2}-68h-19.200Z`, PLUM)).join('') + [0, 1, 2, 3, 4].map(i => fill(`M${-48 + i * 19.2}-68h19.200q0 8-9.600 8t-9.600-8Z`, i % 2 ? '#fff' : PLUM)).join('')],
    barrel: ['wooden barrel', 27, 58, fill('M-20-54H20Q30-28 20 0H-20Q-30-28-20-54Z', '#b4702f') + line('M-8-53Q-11-28-8-1M8-53Q11-28 8-1', '#82481a', 1.8) + line('M-23-42H23M-23-13H23', '#4a4658', 5) + oval(0, -54, 20, 5.5, '#82481a') + oval(0, -54, 16, 3.6, '#5a2f0e')],
    globe: ['globe', 28, 76, line('M-18 0H18M0-2V-14M-16-14H16M21-60A27 27 0 0 1-9-19', '#7a3b22', 5) + dot(0, -46, 23, '#5a86f5') + fill('M-16-60Q-4-70 2-62T-4-50-10-38Q-22-44-16-60ZM6-46Q14-54 21-46 20-34 11-28 4-36 6-46Z', '#5dbb85') + line('M-10-60q3-5 8-6', '#fff', 2.4) + line('M0-74V-69', '#7a3b22', 5)],
    armchair: ['armchair', 40, 66, box(-29, -64, 58, 48, '#a92758', 14) + box(-23, -30, 46, 18, '#e0528a', 6) + box(-38, -40, 17, 36, '#c4366e', 8) + box(21, -40, 17, 36, '#c4366e', 8) + box(-24, -14, 48, 10, '#a92758', 3) + line('M-28-3v2M28-3v2', INK, 6) + dot(-9, -48, 2, '#ffb7a8') + dot(9, -48, 2, '#ffb7a8')],
    bookcart: ['book cart', 40, 64, line('M-34-8V-60M34-8V-60', INK, 4) + box(-36, -36, 72, 5, '#7a3b22', 1) + box(-36, -12, 72, 5, '#7a3b22', 1) + dot(-28, -4, 4.5, INK) + dot(28, -4, 4.5, INK) + [[PLUM, 19], [GOLD, 16], [COBALT, 20], [CORAL, 17], ['#2f9d86', 19], [PLUM, 15]].map(([c, h], i) => box(-30 + i * 10, -36 - h, 9, h, c, 1)).join('') + [[COBALT, 17], [CORAL, 19], ['#2f9d86', 15], [GOLD, 18]].map(([c, h], i) => box(-30 + i * 10, -12 - h, 9, h, c, 1)).join('')],
    floorlamp: ['floor lamp', 24, 98, line('M0-4V-68', '#7a3b22', 4.5) + oval(0, -3, 15, 4, '#7a3b22') + fill('M-22-66H22L38-8H-38Z', '#ffe08a', 'opacity=".28"') + fill('M-12-96H12L23-66H-23Z', GOLD) + line('M-17-79h34', '#c98500', 2.4) + line('M12-66v11', INK, 1.6)],
  };

  /* ---------- places. Each has a way out, wall decoration for the other two columns, and a group to count overhead ---------- */
  const LAMP = (x, y, c) => line(`M${x} 0V${y - 12}`, INK, 1.8) + fill(`M${x - 11} ${y}Q${x - 10} ${y - 14} ${x} ${y - 14}T${x + 11} ${y}Z`, c) + fill(`M${x - 5} ${y}a5 4 0 0 0 10 0Z`, '#fff3b8');
  const BIRD = (x, y, f) => `<g transform="translate(${x} ${y}) scale(${f} 1)">${fill('M-13-3L-5-9Q0-15 5-13 6-19 11-18 15-17 14-13L18-12 14-10Q12-1 3 0H-3Z', '#4d4470')}${fill('M-6-7Q0-11 5-7 1-2-6-4Z', '#8d83b8')}${fill('M14-13L19-12 14-10Z', GOLD)}${dot(11, -14.5, 1.1, '#fff')}${line('M0 0v3M4 0v3', '#4d4470', 1.4)}</g>`;
  const pane = (x, w, body = '') => box(x - w / 2 - 4, 50, w + 8, 66, '#fff', 5) + box(x - w / 2, 54, w, 58, '#bcd2ff', 2) + fill(`M${x - w / 2} 112V92Q${x - w / 4} 82 ${x} 92T${x + w / 2} 88V112Z`, '#8fc9a4') + body + line(`M${x} 54V112M${x - w / 2} 80H${x + w / 2}`, '#fff', 3);
  const books = (x, w, y, h) => { let s = '', i = 0; for (let a = x; a < x + w - 4; i++) { const b = [6, 8, 5, 7][i * 3 % 4], t = h - [2, 6, 0, 4, 8][(i * 7 + y) % 5]; s += box(a, y - t, Math.min(b, x + w - a), t, [PLUM, GOLD, COBALT, CORAL, '#2f9d86', '#e9d6c6', '#5b2a6e'][(i * 5 + y) % 7], 1); a += b + 1; } return s; };
  const tree = (x, c, d) => box(x - 5, 100, 10, 44, '#7a4a35', 3) + dot(x - 17, 88, 20, c) + dot(x + 17, 88, 20, c) + dot(x, 70, 24, c) + [[-20, 82], [-4, 66], [12, 78], [20, 92], [2, 90]].map(([a, b]) => dot(x + a, b, 3.4, d)).join('');
  const sign = (x, y, text, w = 46) => box(x - w / 2, y, w, 16, GREEN, 4, 'stroke="#fff" stroke-width="2"') + `<text x="${x}" y="${y + 12}" text-anchor="middle" font-family="Figtree,system-ui,sans-serif" font-size="11.500" font-weight="700" fill="#fff" letter-spacing=".6">${text}</text>`;
  const PLACES = {
    cafe: { name: 'A café', exit: 'door', group: ['lamps', 'hanging'], over: 'lamp',
      props: ['tray', 'mug', 'broom', 'book', 'phone', 'flowers', 'cake', 'can', 'guitar'], things: ['table', 'plant', 'rack', 'cat', 'menu'],
      back: box(0, 0, W, 142, '#ffdccb') + box(0, 118, W, 26, '#d9705f') + box(0, 115, W, 5, '#fff3ea') + Array.from({ length: 13 }, (_, i) => line(`M${i * 30} 122V140`, '#b95446', 1.5)).join('') + box(0, 142, W, 258, '#f7e6da') + [[0, 1], [1, 0], [2, 1], [3, 0], [4, 1], [5, 0]].map(([r, o]) => { const a = 142 + r * 43, b = 185 + r * 43; return Array.from({ length: 4 }, (_, i) => { const x = k => 180 + (k - 180) * (1 + r * .12), y = k => 180 + (k - 180) * (1.12 + r * .12), l = (i * 2 + o) * 60 - 30, q = l + 60; return fill(`M${x(l).toFixed()} ${a}H${x(q).toFixed()}L${y(q).toFixed()} ${b}H${y(l).toFixed()}Z`, '#f1cfc0'); }).join(''); }).join(''),
      door: x => box(x - 30, 48, 60, 96, '#fff3ea', 4) + box(x - 25, 53, 50, 91, COBALT, 3) + box(x - 17, 61, 34, 38, '#cfe0ff', 3) + line(`M${x - 11} 72L${x - 2} 63M${x - 11} 82L${x + 8} 63`, '#fff', 2.4) + dot(x + 17, 110, 3.6, GOLD) + box(x - 16, 80, 32, 13, '#fff', 3) + `<text x="${x}" y="90" text-anchor="middle" font-family="Figtree,system-ui,sans-serif" font-size="9.500" font-weight="700" fill="${PLUM}">OPEN</text>`,
      decor: [x => pane(x, 66), x => line(`M${x - 44} 76H${x + 44}M${x - 44} 106H${x + 44}`, '#a8623c', 5) + [-34, -14, 6, 26].map((d, i) => fill(`M${x + d} 62h12l-1 11h-10z`, [CORAL, '#fff', COBALT, GOLD][i])).join('') + [-32, -12, 10, 28].map((d, i) => box(x + d, 88, i % 2 ? 9 : 12, 15, ['#5b2a6e', '#fff', '#2f9d86', CORAL][i], 2)).join(''), x => box(x - 38, 52, 76, 54, PLUM, 4) + box(x - 33, 57, 66, 44, '#ffe9df', 2) + fill(`M${x - 17} 74H${x + 11}L${x + 8} 93Q${x - 3} 97 ${x - 14} 93Z`, CORAL) + line(`M${x + 11} 78q11 0 8 7t-10 3M${x - 9} 69q-4-4 0-7M${x + 2} 69q-4-4 0-7`, CORAL, 3)] },
    park: { name: 'A park', exit: 'gate', group: ['birds', 'in the sky'], over: 'bird',
      props: ['dog', 'kite', 'umbrella', 'book', 'cone', 'camera', 'ball', 'guitar', 'flowers', 'balloon'], things: ['bench', 'bicycle', 'fountain', 'picnic', 'lamp'],
      back: box(0, 0, W, 150, '#d3e1ff') + oval(70, 146, 150, 50, '#b4dcb8') + oval(300, 148, 170, 56, '#a3d0ac') + box(0, 134, W, 266, '#bfe0b4') + fill('M0 232Q90 196 180 226T360 214V292Q270 318 180 300T0 312Z', '#f8e6c8') + fill('M0 340Q120 326 200 352T360 346V400H0Z', '#aed6a6') + [[30, 166], [120, 176], [236, 164], [330, 178], [24, 336], [140, 322], [330, 322], [240, 394], [116, 392]].map(([x, y]) => line(`M${x} ${y}l-3-6M${x} ${y}v-8M${x} ${y}l3-6`, '#7fb585', 1.8)).join(''),
      door: x => line(`M${x - 25} 66Q${x} 40 ${x + 25} 66`, INK, 5) + line([-18, -9, 0, 9, 18].map(d => `M${x + d} ${62 - (18 - Math.abs(d)) * .6}V146`).join(''), INK, 3) + line(`M${x - 25} 82H${x + 25}M${x - 25} 128H${x + 25}`, INK, 3.4) + dot(x, 105, 8, GOLD, `stroke="${INK}" stroke-width="2.500"`) + box(x - 37, 62, 13, 86, '#c9869a', 2) + box(x + 24, 62, 13, 86, '#c9869a', 2) + box(x - 40, 57, 19, 7, '#a35d74', 2) + box(x + 21, 57, 19, 7, '#a35d74', 2) + line(`M${x - 37} 90h13M${x - 37} 118h13M${x + 24} 90h13M${x + 24} 118h13`, '#a35d74', 2),
      decor: [x => tree(x, '#f59a8c', '#ffd2c4'), x => tree(x, '#f2bd4a', '#ffe29a'), x => tree(x, '#57ab7e', '#8fd3a8')] },
    platform: { name: 'A train platform', exit: 'exit', group: ['birds', 'up on the beam'], over: 'bird', beam: 34,
      props: ['suitcase', 'umbrella', 'map', 'mug', 'camera', 'phone', 'dog', 'book', 'guitar', 'flowers'], things: ['bench', 'clock', 'cart', 'ticket', 'plant'],
      back: box(0, 0, W, 144, '#e9d3dd') + Array.from({ length: 6 }, (_, r) => line(`M0 ${50 + r * 16}H360` + Array.from({ length: 12 }, (_, i) => `M${i * 34 + r % 2 * 17} ${50 + r * 16}v16`).join(''), '#d9bccb', 1.5)).join('') + box(0, 0, W, 30, '#cfdcff') + box(0, 33, W, 8, PLUM) + [30, 121, 239, 330].map(x => line(`M${x} 41L${x - 12} 52M${x} 41L${x + 12} 52`, PLUM, 3)).join('') + box(0, 142, W, 258, '#dcdcef') + line('M0 238H360M0 334H360M96 142L40 400M264 142L320 400M180 142V400', '#c6c5e0', 1.8) + box(0, 150, W, 7, GOLD),
      door: x => box(x - 32, 68, 64, 76, '#fff', 3) + box(x - 27, 73, 54, 71, '#54305a', 2) + [0, 1, 2, 3, 4].map(i => box(x - 27, 133 - i * 11, 54, 11, ['#d9c7e6', '#c2abd4', '#a98fc0', '#8f73aa', '#765992'][i])).join('') + line(`M${x - 22} 138L${x - 12} 90M${x + 22} 138L${x + 12} 90`, GOLD, 2.6) + sign(x, 50, 'EXIT'),
      decor: [x => fill(`M${x - 44} 142V86Q${x - 44} 54 ${x} 54T${x + 44} 86V142Z`, '#fff') + fill(`M${x - 38} 142V88Q${x - 38} 60 ${x} 60T${x + 38} 88V142Z`, '#aebfee') + box(x - 27, 74, 54, 68, COBALT, 12) + box(x - 20, 82, 40, 24, '#e3ebff', 5) + line(`M${x} 82V106`, COBALT, 3) + box(x - 27, 112, 54, 8, CORAL) + dot(x - 17, 128, 4.5, '#ffe9a0') + dot(x + 17, 128, 4.5, '#ffe9a0'), x => box(x - 40, 60, 80, 54, INK, 5) + [70, 82, 94, 106].map((y, i) => line(`M${x - 32} ${y}h${[26, 32, 22, 28][i]}M${x + 12} ${y}h18`, i ? '#fff' : GOLD, 3.4)).join(''), x => box(x - 27, 56, 54, 64, '#fff', 3) + box(x - 22, 61, 44, 54, '#ffcf9e') + dot(x + 9, 74, 7, '#f0705c') + fill(`M${x - 22} 104L${x - 7} 80 ${x + 5} 96 ${x + 12} 88 ${x + 22} 102V115H${x - 22}Z`, '#5b2a6e') + fill(`M${x - 12} 88L${x - 7} 80 ${x - 2} 87Z`, '#fff')] },
    market: { name: 'A street market', exit: 'archway', group: ['birds', 'on the string'], over: 'bird', beam: 31, string: true,
      props: ['apples', 'flowers', 'umbrella', 'broom', 'cone', 'camera', 'dog', 'balloon', 'cake', 'mug'], things: ['fruit', 'bicycle', 'barrel', 'cat', 'menu'],
      back: box(0, 0, W, 146, '#d3e1ff') + box(0, 40, 121, 106, '#ffb9a6') + box(121, 40, 118, 106, '#ffe7b8') + box(239, 40, 121, 106, '#e6c3e0') + box(0, 38, 121, 6, '#d9705f') + box(121, 38, 118, 6, '#d99a2b') + box(239, 38, 121, 6, '#8d4f8a') + box(0, 142, W, 258, '#f5ead9') + Array.from({ length: 9 }, (_, r) => Array.from({ length: 6 }, (_, i) => `<path d="M${i * 64 + r % 2 * 32 - 14} ${164 + r * 28}q9-7 18 0" fill="none" stroke="#e0cdb2" stroke-width="2" stroke-linecap="round"/>`).join('')).join(''),
      door: x => fill(`M${x - 38} 146V84Q${x - 38} 48 ${x} 48T${x + 38} 84V146Z`, '#c9b3c2') + line(`M${x - 38} 108h11M${x + 27} 108h11M${x - 34} 74l9 5M${x + 34} 74l-9 5M${x} 48v10M${x - 38} 128h11M${x + 27} 128h11`, '#9c8094', 2) + fill(`M${x - 27} 146V86Q${x - 27} 58 ${x} 58T${x + 27} 86V146Z`, '#8fb0ff') + fill(`M${x - 27} 146V118Q${x - 8} 104 ${x + 6} 116T${x + 27} 112V146Z`, '#7cc09a') + fill(`M${x - 5} 118H${x + 5}L${x + 17} 146H${x - 17}Z`, '#fff0cf'),
      decor: [PLUM, COBALT, '#2f9d86'].map(c => x => [-24, 24].map(d => box(x + d - 13, 58, 26, 40, '#fff', 3) + box(x + d - 10, 61, 20, 34, '#7d8fe0', 1) + line(`M${x + d} 61V95M${x + d - 10} 77h20`, '#fff', 2.4) + box(x + d - 21, 59, 8, 38, c, 1.5) + box(x + d + 13, 59, 8, 38, c, 1.5)).join('') + box(x - 44, 112, 88, 5, '#fff', 2)) },
    library: { name: 'A library', exit: 'door', group: ['lamps', 'hanging'], over: 'lamp',
      props: ['book', 'stack', 'can', 'map', 'camera', 'mug', 'flowers', 'broom', 'tray', 'phone'], things: ['globe', 'armchair', 'bookcart', 'floorlamp', 'plant'],
      back: box(0, 0, W, 144, '#efd9e6') + box(0, 138, W, 6, '#7a3b22') + box(0, 144, W, 256, '#e6cfb6') + [168, 200, 240, 288, 342].map(y => line(`M0 ${y}H360`, '#d5b797', 1.6)).join('') + fill('M52 208H308L338 384H22Z', '#8495e6') + fill('M62 215H298L325 377H35Z', '#a9b6f4') + fill('M72 222H288L313 370H47Z', '#b9c4f8'),
      door: x => fill(`M${x - 33} 144V80Q${x - 33} 47 ${x} 47T${x + 33} 80V144Z`, '#5b2a1a') + fill(`M${x - 27} 144V81Q${x - 27} 53 ${x} 53T${x + 27} 81V144Z`, '#c4703a') + line(`M${x} 53V144`, '#5b2a1a', 3) + fill(`M${x - 5} 78H${x - 21}Q${x - 19} 62 ${x - 5} 60ZM${x + 5} 78H${x + 21}Q${x + 19} 62 ${x + 5} 60Z`, '#ffe9a0') + box(x - 21, 86, 16, 46, '#a85a2a', 2) + box(x + 5, 86, 16, 46, '#a85a2a', 2) + dot(x - 5, 108, 3, GOLD) + dot(x + 5, 108, 3, GOLD),
      decor: [0, 1, 2].map(k => x => k < 2 ? box(x - 50, 46, 100, 98, '#7a3b22', 3) + [76, 107, 138].map((y, i) => box(x - 45, y - 26, 90, 26, '#54240f') + books(x - 44 + (i + k) % 2 * 9, 78, y, 23)).join('') : pane(x, 56)) },
  };
  const OVER = { lamp: (x, y, i) => LAMP(x, y, i % 2 ? '#e8604c' : PLUM), bird: (x, y, i, f) => BIRD(x, y, f) };

  /* ---------- making a scene ---------- */
  const AREA = r => ['Back', 'Middle', 'Front'][r], SIDE = ['Left', 'Middle', 'Right'];
  const areaName = s => s === 4 ? 'Center' : `${AREA(Math.floor(s / 3))} ${SIDE[s % 3].toLowerCase()}`;
  const spot = (s, dx) => ({ x: COLS[s % 3] + dx, y: ROWS[Math.floor(s / 3)], k: SIZE[Math.floor(s / 3)] });
  const makePeople = (place, n, hats) => {
    const wear = sample(Object.keys(OUTFITS), n), props = [], skins = shuffle(SKIN), styles = shuffle(Object.keys(HAIR));
    for (const p of shuffle(place.props)) if (props.length < n && !(p === 'book' && props.includes('stack')) && !(p === 'stack' && props.includes('book'))) props.push(p);
    const topped = sample([...wear.keys()].filter(i => props[i] !== 'umbrella'), hats);          // an umbrella would hide the hat
    return wear.map((w, i) => {
      const skin = skins[i % 7], deep = SKIN.indexOf(skin) > 3, hat = topped.includes(i) ? { kind: int(0, 2), color: pick([PLUM, COBALT, '#2f9d86']) } : null, hair = styles[i % 8], old = Math.random() < .2;
      return { person: true, wear: w, prop: props[i], skin, hair: hat && ['afro', 'bun', 'bald', 'curls'].includes(hair) ? pick(['short', 'bob', 'long']) : hair, hat, tone: old ? '#c9c4cf' : deep ? pick(['#1d1518', '#2e1a17']) : pick(['#38211b', '#7a3f1f', '#b5522b', '#d9a557']), beard: w !== 'dress' && ['short', 'bald', 'curls'].includes(hair) && Math.random() < .5, glasses: Math.random() < .25, phase: rand(0, 6) };
    });
  };
  const makeScene = (s, last) => {
    const id = pick(Object.keys(PLACES).filter(k => k !== last)), place = PLACES[id];
    const things = s.slots < 3 ? 1 : Math.max(1, Math.round(s.slots * .35) + (s.slots > 4 ? int(-1, 1) : 0)), n = s.slots - things;
    const hats = n > 3 ? int(0, 1) + int(0, 3) : int(0, Math.min(1, n)), slots = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]), exit = int(0, 2);
    const blocked = slots.indexOf(exit); if (blocked >= n && blocked < s.slots) { const j = pick([...slots.keys()].filter(i => i < n || i >= s.slots)); [slots[blocked], slots[j]] = [slots[j], slots[blocked]]; }   // nothing stands in the way out
    const items = [...makePeople(place, n, hats), ...sample(place.things, things).map(t => ({ thing: t }))];
    items.forEach((it, i) => { it.slot = slots[i]; it.dx = it.thing ? int(-5, 5) : int(-8, 8); it.f = it.slot % 3 === 0 ? 1 : it.slot % 3 === 2 ? -1 : pick([-1, 1]); if (it.person) it.dx -= it.f * (it.prop === 'dog' ? 14 : 7); });
    const tops = items.filter(i => i.thing); if (tops.some(i => THINGS[i.thing][2] > 88 && tops.some(o => o.slot === i.slot - 3))) return makeScene(s, last);   // a tall thing right in front of another reads as one odd object
    let walk = null;
    if (s.walk) {                                                  // someone goes to a free place right beside theirs
      const free = slots.slice(items.length), near = (a, b) => Math.abs(a % 3 - b % 3) < 2 && Math.abs(Math.floor(a / 3) - Math.floor(b / 3)) < 2;
      const pairs = items.filter(p => p.person).flatMap(p => free.filter(t => near(p.slot, t)).map(to => ({ who: p, from: p.slot, to })));
      if (!pairs.length) return makeScene(s, last);
      walk = pick(pairs); walk.f = Math.sign(walk.to % 3 - walk.from % 3) || walk.who.f;
      const end = walk.to % 3; walk.endF = end === 0 ? 1 : end === 2 ? -1 : walk.f; walk.endDx = -walk.endF * (walk.who.prop === 'dog' ? 14 : 7);
    }
    const count = s.group ? int(1, 3) + int(0, 3) : 0, span = 320 / Math.max(count, 1);
    const group = Array.from({ length: count }, (_, i) => ({ x: Math.round(20 + span * (i + .5) + rand(-.18, .18) * span), y: place.over === 'lamp' ? int(24, 38) : place.beam ? place.beam : int(20, 40), f: pick([-1, 1]) }));
    return { id, place, items, people: items.filter(i => i.person), things: items.filter(i => i.thing), walk, exit, group, decor: sample([0, 1, 2], 2) };
  };
  /* Where someone stands `t` of the way through their walk (0 to 1). */
  const stand = (sc, it, t = 1) => {
    if (!sc.walk || sc.walk.who !== it) return { ...spot(it.slot, it.dx), f: it.f || 1 };
    const w = sc.walk, a = spot(w.from, it.dx), b = spot(w.to, w.endDx), m = (p, q) => p + (q - p) * t;
    return { x: m(a.x, b.x), y: m(a.y, b.y), k: m(a.k, b.k), f: t <= 0 ? it.f : t >= 1 ? w.endF : w.f };
  };
  const placeAt = p => `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${(p.k * p.f).toFixed(3)} ${p.k.toFixed(3)})`;
  const moverOf = sc => sc.walk && sc.walk.who;
  const drawScene = (sc, t, extra = '') => {
    const p = sc.place, rest = [0, 1, 2].filter(c => c !== sc.exit);
    const items = [...sc.items].map(it => ({ it, at: stand(sc, it, t) })).sort((a, b) => a.at.y - b.at.y || (a.it.thing ? -1 : 1));
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${p.name} with people in it">${DEFS}<g clip-path="url(#la-frame)">${p.back}${rest.map((c, i) => p.decor[sc.decor[i]](COLS[c])).join('')}${p.door(COLS[sc.exit])}
      ${p.string ? line('M-4 24Q180 42 364 24', INK, 1.8) : ''}${sc.group.map((g, i) => OVER[p.over](g.x, p.string ? +(24 + 9 * (1 - ((g.x - 180) / 184) ** 2)).toFixed(1) - 3 : g.y, i, g.f)).join('')}
      <g class="floor">${items.map(({ it, at: a }) => `<g class="${it === moverOf(sc) ? 'mover' : it.person ? 'one' : 'thing'}" transform="${placeAt(it.thing ? { ...a, f: 1 } : a)}">${it.person ? drawPerson(it) : oval(0, 0, THINGS[it.thing][1], 5, '#2b0f1c', 'opacity=".16"') + THINGS[it.thing][3]}</g>`).join('')}</g>${extra}</g></svg>`;
  };
  const COVER = `<svg class="cover" viewBox="0 0 360 240" preserveAspectRatio="none" aria-hidden="true"><rect width="360" height="240" fill="#a3204f"/>${Array.from({ length: 9 }, (_, i) => `<path d="M${i * 40} 0h20v240h-20z" fill="#8a1440"/><path d="M${i * 40 + 27} 0h5v240h-5z" fill="#bf3a68"/>`).join('')}<path d="M0 0H360V14H0Z" fill="#f5b52e"/><path d="M0 14H360" stroke="#c98500" stroke-width="3"/>${Array.from({ length: 12 }, (_, i) => `<path d="M${i * 30} 15h30q-3 13-15 13t-15-13z" fill="${i % 2 ? '#f0705c' : '#f58b78'}"/>`).join('')}</svg>`;

  /* ---------- questions. Each returns {q, answer, options, cols, tell, rings} or null when it does not suit the scene ---------- */
  const cap = s => s[0].toUpperCase() + s.slice(1), who = p => `the person in the ${OUTFITS[p.wear].name}`, label = v => ({ value: v, label: v });
  const ringOf = (sc, it) => {
    const a = stand(sc, it); if (it.thing) { const [, w, h] = THINGS[it.thing]; return { x: a.x, y: a.y - h * a.k / 2, a: Math.max(34, w * a.k + 9), b: h * a.k / 2 + 11 }; }
    const x = PROPS[it.prop], up = ['umbrella', 'balloon'].includes(it.prop) ? 9 : 0; return { x: a.x + a.f * a.k * (x.wide ? 26 : 10), y: a.y - (46 + up) * a.k, a: (x.wide ? 58 : 41), b: (55 + up) * a.k };
  };
  const exitRing = sc => ({ x: COLS[sc.exit], y: 95, a: 46, b: 58 });
  /* Numbers run in order. `lows` are the possible lowest ones, chosen so the right answer is as likely to sit in any place. */
  const numbers = (n, q, tell, rings, lows) => { const low = pick([0, 1, 2, 3].map(i => n - i).filter(v => v >= lows[0] && v <= lows[1])); return { q, answer: n, options: [0, 1, 2, 3].map(i => label(low + i)), tell, rings, cols: 4 }; };
  const from = (right, others, n) => shuffle([right, ...sample([...new Set(others)].filter(o => o !== right), n - 1)]);
  const whoOptions = (p, sc, n) => from(p, sc.people, Math.min(n, sc.people.length)).map(o => ({ value: o.wear, label: cap(OUTFITS[o.wear].name) }));
  /* What others in the scene hold comes first among the wrong answers, then what people here often hold. */
  const propOptions = (p, sc, n, key) => {
    const clash = p.prop === 'book' ? 'stack' : p.prop === 'stack' ? 'book' : '', here = shuffle(sc.people.filter(o => o !== p && PROPS[o.prop][key]).map(o => o.prop)), more = shuffle(sc.place.props.filter(o => PROPS[o][key] && o !== p.prop && o !== clash && !here.includes(o)));
    return shuffle([p.prop, ...[...here, ...more].slice(0, n - 1)]).map(o => ({ value: o, label: PROPS[o][key] }));
  };
  const near = sc => { const d = sc.people.map(p => { const a = stand(sc, p); return { p, d: Math.hypot(a.x - COLS[sc.exit], a.y - 150) }; }).sort((a, b) => a.d - b.d); return d.length > 2 && d[0].d < d[1].d * .74 ? d[0].p : null; };
  const ASK = {
    exit: { min: 1, make: sc => ({ q: `Which side was the ${sc.place.exit} on?`, answer: SIDE[sc.exit], options: SIDE.map(label), cols: 3, tell: `The ${sc.place.exit} was ${['on the left', 'in the middle', 'on the right'][sc.exit]}.`, rings: [exitRing(sc)] }) },
    where: { min: 1, weight: 1.4, make(sc, s) {
      const it = pick(Math.random() < .5 && sc.things.length ? sc.things : sc.people), name = it.thing ? 'the ' + THINGS[it.thing][0] : who(it), moved = sc.walk && sc.walk.who === it, slot = moved ? sc.walk.to : it.slot;
      const q = moved ? `Where did ${name} end up?` : `Where was ${name}?`, rings = [ringOf(sc, it)], verb = moved ? 'ended up' : 'was';
      if (!s.area) return { q, answer: SIDE[slot % 3], options: SIDE.map(label), cols: 3, tell: `${cap(name)} ${verb} ${['on the left', 'in the middle', 'on the right'][slot % 3]}.`, rings };
      const taken = sc.items.map(o => o === it && moved ? sc.walk.from : o.slot), opts = from(slot, moved ? [sc.walk.from, ...sample(taken.filter(o => o !== sc.walk.from), 2)] : taken, 4);
      return { q, answer: slot, cols: 2, options: opts.map(v => ({ value: v, label: areaName(v), html: `<span class="area"><svg viewBox="0 0 30 30" aria-hidden="true">${Array.from({ length: 9 }, (_, i) => `<rect x="${1.5 + i % 3 * 9.5}" y="${1.5 + Math.floor(i / 3) * 9.5}" width="8" height="8" rx="2" fill="${i === v ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.300" ${i === v ? '' : 'opacity=".45"'}/>`).join('')}</svg>${areaName(v)}</span>` })), tell: `${cap(name)} ${verb} ${slot === 4 ? 'in the center' : `${['at the back', 'in the middle row', 'at the front'][Math.floor(slot / 3)]}, ${['on the left', 'in the middle', 'on the right'][slot % 3]}`}.`, rings };
    } },
    hold: { min: 1, weight: 1.2, make(sc, s) { const p = pick(sc.people); return { q: `What did ${who(p)} have?`, answer: p.prop, options: propOptions(p, sc, s.opts, 'name'), tell: `${cap(who(p))} had ${PROPS[p.prop].name.replace(/^A/, 'a')}.`, rings: [ringOf(sc, p)] }; } },
    seen: { min: 1, weight: .7, make(sc, s) { const t = pick(sc.things).thing, gone = sc.place.things.filter(o => !sc.things.some(i => i.thing === o)); if (gone.length < s.opts - 1) return null; return { q: 'Which of these did you see?', answer: t, options: from(t, gone, s.opts).map(o => ({ value: o, label: cap(THINGS[o][0]) })), tell: `The ${THINGS[t][0]} was here.`, rings: [ringOf(sc, sc.things.find(i => i.thing === t))] }; } },
    who: { min: 3, weight: 1.4, make(sc, s) { if (sc.people.length < 3) return null; const p = pick(sc.people); return { q: `Who had ${PROPS[p.prop].the}?`, answer: p.wear, options: whoOptions(p, sc, s.opts), tell: `${cap(who(p))} had ${PROPS[p.prop].the}.`, rings: [ringOf(sc, p)] }; } },
    next: { min: 3, weight: 1.2, make(sc, s) { const p = pick(sc.people); if (!PROPS[p.prop].next) return null; return { q: `What will ${who(p)} probably do next?`, answer: p.prop, options: propOptions(p, sc, s.opts, 'next'), tell: `They had ${PROPS[p.prop].name.replace(/^A/, 'a')}, ready to ${PROPS[p.prop].next.replace(/^./, c => c.toLowerCase())}.`, rings: [ringOf(sc, p)] }; } },
    near: { min: 5, weight: 1.6, make(sc, s) { const p = near(sc); return p && { q: `${sc.walk ? 'At the end, who' : 'Who'} was nearest the ${sc.place.exit}?`, answer: p.wear, options: whoOptions(p, sc, s.opts), tell: `${cap(who(p))} was nearest the ${sc.place.exit}.`, rings: [ringOf(sc, p)], link: true }; } },
    group: { min: 5, make: sc => sc.group.length ? numbers(sc.group.length, `How many ${sc.place.group.join(' were ')}?`, sc.group.length > 1 ? `There were ${sc.group.length} ${sc.place.group.join(' ')}.` : `There was 1 ${sc.place.group.join(' ').replace('s ', ' ')}.`, sc.group.map(g => ({ x: g.x, y: sc.place.over === 'lamp' ? g.y - 6 : g.y - 9, a: 19, b: 17, n: true })), [1, 3]) : null },
    people: { min: 13, weight: .8, make(sc, s) {                   // the three counts this level can have, each as likely as the others
      if (s.slots < 6) return null; const mid = s.slots - Math.round(s.slots * .35), n = sc.people.length;
      return { q: 'How many people were there?', answer: n, options: [mid - 1, mid, mid + 1].map(label), cols: 3, tell: `There were ${n} people.`, rings: sc.people.map(p => ({ ...ringOf(sc, p), n: true })).sort((a, b) => a.y - b.y) };
    } },
    hats: { min: 9, make(sc) { if (sc.people.length < 4) return null; const h = sc.people.filter(p => p.hat); return numbers(h.length, 'How many people wore a hat?', h.length ? `${h.length} ${h.length > 1 ? 'people' : 'person'} wore a hat.` : 'Nobody wore a hat this time.', h.map(p => { const a = stand(sc, p); return { x: a.x, y: a.y - 81 * a.k, a: 24, b: 23, n: true }; }), [0, 1]); } },
    moved: { min: 8, make(sc, s) { if (!sc.walk || sc.people.length < 3) return null; const p = sc.walk.who; return { q: 'Who walked to a new place?', answer: p.wear, options: whoOptions(p, sc, s.opts), tell: `${cap(who(p))} walked over here.`, rings: [ringOf(sc, p)], path: true }; } },
  };
  const makeRound = (level, memo = {}) => {
    const s = spec(level), sc = makeScene(s, memo.place), used = memo.kinds || [];
    const kinds = Object.keys(ASK).filter(k => level >= ASK[k].min && !used.includes(k));
    for (let pool = kinds; ;) {
      let r = Math.random() * pool.reduce((n, k) => n + (ASK[k].weight || 1), 0); const kind = pool.find(k => (r -= ASK[k].weight || 1) < 0) || pool[0], ask = ASK[kind].make(sc, s);
      if (ask) {
        memo.place = sc.id; memo.kinds = [kind, ...used].slice(0, 2); return { s, sc, kind, ...ask };
      }
      pool = pool.filter(k => k !== kind); if (!pool.length) pool = ['exit', 'hold'];
    }
  };
  const ringArt = r => {
    const sh = r.rings.map(o => `<ellipse cx="${o.x.toFixed(1)}" cy="${o.y.toFixed(1)}" rx="${o.a}" ry="${o.b.toFixed(1)}"`), sc = r.sc; let more = '';
    if (r.link) { const o = exitRing(sc); more = `<ellipse cx="${o.x}" cy="${o.y}" rx="${o.a}" ry="${o.b}" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="2 9" stroke-linecap="round"/>`; }
    if (r.path) { const a = stand(sc, sc.walk.who, 0), b = stand(sc, sc.walk.who); more = line(`M${a.x} ${a.y - 4}L${b.x} ${b.y - 4}`, '#fff', 5, 'stroke-dasharray="1 11"'); }
    const holes = r.link ? `<ellipse cx="${COLS[sc.exit]}" cy="95" rx="46" ry="58" fill="#777"/>` : '';
    return `<mask id="la-hole"><rect width="${W}" height="${H}" fill="#fff"/>${holes}${sh.map(e => e + ' fill="#000"/>').join('')}</mask><rect width="${W}" height="${H}" fill="${INK}" opacity=".46" mask="url(#la-hole)"/>${more}${sh.map(e => e + ` fill="none" stroke="#fff" stroke-width="8"/>` + e + ` fill="none" stroke="${PLUM}" stroke-width="4"/>`).join('')}
      ${r.rings.map((o, i) => o.n ? at(o.x, o.b > 30 ? o.y - o.b + 6 : o.y + o.b + 5, 1, dot(0, 0, 10, PLUM, 'stroke="#fff" stroke-width="2"') + `<text y="5" text-anchor="middle" font-family="Figtree,system-ui,sans-serif" font-size="14" font-weight="700" fill="#fff">${i + 1}</text>`) : '').join('')}`;
  };

  Brain.register({
    id: 'look-around', name: 'Look around', skill: 'attention',
    blurb: 'Take in a whole scene, then answer one question about it.',
    how: ['You see an everyday place for a few seconds. Let your eyes travel all around it.', 'Notice who is there, what they have, and where the way out is.', 'Then the curtain closes and you get one question. Take as long as you like to answer.'],
    keys: 'Number keys pick an answer',
    icon: '<path d="M4 24C10 14 17 10 24 10S38 14 44 24C38 34 31 38 24 38S10 34 4 24Z"/><circle cx="24" cy="24" r="6.500"/><path d="M14 4l-4-1M34 4l4-1M14 44l-4 1M34 44l4 1" opacity=".5"/>',
    trials: 8,
    makeRound, drawScene,                                          // not used by the app; handy for checking thousands of rounds
    measure: l => { const s = spec(l); return `${s.n} things to notice, ${(s.ms / 1000).toFixed(1)} seconds to look${s.walk ? ', someone moves' : ''}`; },
    async trial(ctx) {
      const r = makeRound(ctx.level, ctx.memo), { s, sc } = r, view = document.createElement('div'); view.className = 'view';
      ctx.say(`${sc.place.name}. Look all around.`); view.innerHTML = COVER; ctx.stage.append(view);
      await ctx.sleep(1100);
      view.innerHTML = drawScene(sc, 0);
      const floor = view.querySelector('.floor'), mover = view.querySelector('.mover'), legs = mover ? [...mover.querySelectorAll('.leg')] : [], sways = [...view.querySelectorAll('.sway')], tails = [...view.querySelectorAll('.tail')];
      const t0 = s.ms * .25, t1 = s.ms * .72; let sorted = false;
      await ctx.animate(s.ms, e => {
        if (!ctx.reduced) { sways.forEach((g, i) => g.setAttribute('transform', `rotate(${(Math.sin(e / 620 + i * 1.7) * .9).toFixed(2)})`)); tails.forEach(g => g.setAttribute('transform', `rotate(${(Math.sin(e / 90) * 14).toFixed(1)} -17 -22)`)); }
        if (!mover) return;
        const u = Math.min(1, Math.max(0, (e - t0) / (t1 - t0))), t = ctx.reduced ? +(u > .5) : u * u * (3 - 2 * u);   // with reduced motion they change place in one step
        mover.setAttribute('transform', placeAt(stand(sc, sc.walk.who, t)));
        const swing = !ctx.reduced && u > 0 && u < 1 ? Math.sin(e / 95) * 17 : 0; legs.forEach((g, i) => g.setAttribute('transform', `rotate(${(i ? -swing : swing).toFixed(1)} 0 -30)`));
        if (!sorted && t >= .5) { sorted = true; const y = stand(sc, sc.walk.who).y, rest = [...floor.children].filter(g => g !== mover), next = rest.find(g => +g.getAttribute('transform').match(/ ([\d.]+)\)/)[1] > y); floor.insertBefore(mover, next || null); }
      });
      view.innerHTML = COVER; ctx.say('Hold it in mind.'); await ctx.sleep(500);
      ctx.say(r.q);
      const a = await ctx.choose(r.options, { correct: r.answer, cols: r.cols || (r.options.length < 4 ? 1 : 2) });
      if (!a.ok) {
        ctx.say(r.tell); ctx.stage.querySelector('.choices').remove(); view.innerHTML = drawScene(sc, 1, ringArt(r));
        await ctx.sleep(1700);
      }
      return { correct: a.ok, ms: a.ms };
    },
  });
})();
