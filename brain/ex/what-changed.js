/* Memory: look at a home scene, then find the one thing that is different when it comes back. */
(() => {
  const { lerp, geo, rand, int, pick, shuffle, sample, clamp } = Brain.util;
  /* Kinds of change arrive one by one, easiest first; `close` is how often a swap or a move is a small one. */
  const spec = l => {
    const ramp = (from, to) => clamp((l - from + 1) / 4, 0, 1) * to, early = lerp(l, 3, 1);
    return { n: Math.round(lerp(l, 4, 14)), look: geo(l, 8000, 3000), gap: geo(l, 800, 5000), close: clamp((l - 5) / 15, 0, 1),
      mix: { swap: early, gone: early, added: early, moved: ramp(4, 2), state: ramp(5, 2), turned: ramp(7, 2), pattern: ramp(9, 2) } };
  };
  const secs = ms => { const n = +(ms / 1000).toFixed(1); return `${n} second${n === 1 ? '' : 's'}`; };
  const W = 340, H = 400;                                          // the scene, in drawing units

  /* ---------- things ----------
     Each stands on 0,0, about 68 wide and 68 high. c is [main, dark]. body() carries the pattern. */
  const INK = '#2b0f1c', CREAM = '#fff3e0', LEAF = '#2f8f6b', LEAF2 = '#1d6b50', WOOD = '#c98352', WOOD2 = '#96562f', STEEL = '#c9cfe6', STEEL2 = '#8d96bd';
  const CORAL = ['#ee5f4b', '#b23630'], PLUM = ['#9c1a48', '#640c2d'], COBALT = ['#3a4fdc', '#202f9e'], GOLD = ['#ffc23d', '#c98412'], TEAL = ['#219079', '#125c4c'];
  const COLORS = [CORAL, PLUM, COBALT, GOLD, TEAL], PATTERNS = ['plain', 'striped', 'dotted', 'checked'];
  const P = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
  const S = (d, w, color, more = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
  const C = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
  const E = (x, y, rx, ry, fill) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
  const R = (x, y, w, h, r, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
  const round = (x, y, w, h, r) => `M${x + r} ${y}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - 2 * r}q0 ${r} ${-r} ${r}h${2 * r - w}q${-r} 0 ${-r} ${-r}v${2 * r - h}q0 ${-r} ${r} ${-r}Z`;
  const shaded = (d, fill) => P(d, fill) + P(d, 'url(#wc-shade)');
  const body = (o, d) => P(d, o.c[0]) + (o.pat === 'plain' ? '' : P(d, `url(#wc-${o.pat}${o.c === GOLD ? '-dark' : ''})`)) + P(d, 'url(#wc-shade)', `stroke="${o.c[0]}" stroke-width="1.8" stroke-linejoin="round"`);
  const leaf = (x, y, a, k = 1, f = LEAF) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})">${P('M0 0C-10-9-9-22 0-32C9-22 10-9 0 0Z', f)}${S('M0-3V-24', 1.6, '#ffffff66')}</g>`;
  const pot = o => body(o, 'M-18-24H18L14-3Q13 0 10 0H-10Q-13 0-14-3Z') + R(-21, -29, 42, 8, 3, o.c[1]);
  const apple = (x, y, f = '#e2432f') => C(x, y, 9, f) + E(x - 3, y - 3, 2, 3, '#ffffff88') + S(`M${x} ${y - 8}q1-4 4-5`, 2, WOOD2);

  const THINGS = {
    mug: { name: 'mug', fam: 'small', p: 1, t: ['handle on the right', 'handle on the left'], draw: o => S('M18-37C39-42 39-8 16-12', 7, o.c[1]) + body(o, 'M-24-46H20V-9Q20 0 11 0H-15Q-24 0-24-9Z') + E(-2, -46, 22, 6, o.c[1]) + E(-2, -45, 17, 3.6, '#5a2b1d') },
    teapot: { name: 'teapot', fam: 'wide', p: 1, t: 1, draw: o => S('M-19-38C-40-42-40-10-18-13', 6, o.c[1]) + P('M16-22C28-24 24-40 33-46L37-41C33-34 35-12 15-7Z', o.c[1]) + body(o, 'M-24-23C-24-41-13-47 0-47S24-41 24-23C24-8 17 0 12 0H-12C-17 0-24-8-24-23Z') + P('M-14-44Q0-58 14-44Z', o.c[1]) + C(0, -55, 4.5, o.c === GOLD ? CORAL[0] : GOLD[0]) },
    jar: { name: 'cookie jar', fam: 'round', p: 1, s: ['closed', 'open'], draw: o => (o.on ? C(-8, -46, 9, '#d9924d') + C(8, -48, 9, '#c67a38') + C(-10, -48, 1.6, INK) + C(-5, -50, 1.6, INK) + C(6, -51, 1.6, INK) + C(11, -50, 1.6, INK) : '') + body(o, 'M-18-44H18C26-38 26-28 26-20C26-6 20 0 12 0H-12C-20 0-26-6-26-20C-26-28-26-38-18-44Z') + (o.on ? '' : P('M-21-43Q-19-54 0-54T21-43Z', o.c[1]) + C(0, -58, 5, o.c[1])) },
    fruit: { name: 'bowl of fruit', fam: 'wide', p: 1, draw: o => apple(-14, -32) + S('M22-36Q8-52-6-40', 9, GOLD[0]) + C(8, -31, 9, '#f08a2e') + apple(-1, -30, '#8fb243') + body(o, 'M-31-27H31C29-9 16-4 10-4V0H-10V-4C-16-4-29-9-31-27Z') },
    plant: { name: 'potted plant', fam: 'tall', p: 1, draw: o => leaf(-4, -24, -58, 1.05, LEAF2) + leaf(4, -24, 58, 1.05, LEAF2) + leaf(-2, -26, -28, 1.2) + leaf(3, -26, 28, 1.2) + leaf(0, -26, 0, 1.25, LEAF2) + pot(o) },
    bottle: { name: 'oil bottle', fam: 'tall', draw: () => R(-5, -66, 10, 10, 3, WOOD) + shaded('M-6-58H6V-46C6-40 14-38 14-28V-4Q14 0 10 0H-10Q-14 0-14-4V-28C-14-38-6-40-6-46Z', '#7f9a2f') + R(-14, -26, 28, 16, 0, CREAM) + E(0, -18, 6, 4, '#7f9a2f') },
    book: { name: 'book', fam: 'flat', s: ['closed', 'open'], draw: o => o.on ? P('M0-6C-10-14-24-14-35-9V-46C-24-51-10-50 0-42C10-50 24-51 35-46V-9C24-14 10-14 0-6Z', o.c[1]) + P('M0-11C-9-18-20-19-31-15V-47C-20-51-9-50 0-43Z', CREAM) + P('M0-11C9-18 20-19 31-15V-47C20-51 9-50 0-43Z', '#f5dfc6') + S('M-25-39q9-2 18 3M-25-31q9-2 18 3M-25-23q9-2 18 3M7-36q9-5 18-3M7-28q9-5 18-3', 2, '#a87587') + S('M-14 0L-6-8M14 0L6-8', 4, WOOD2)
      : R(-19, -52, 40, 52, 3, CREAM) + shaded(round(-22, -54, 40, 54, 4), o.c[0]) + R(-22, -54, 8, 54, 3, o.c[1]) + R(-8, -43, 20, 12, 2, CREAM) + S('M-4-37H8', 2, INK) },
    bread: { name: 'loaf of bread', fam: 'wide', draw: () => shaded('M-32-6V-22C-36-34-24-40-14-37C-6-43 6-43 14-37C26-40 36-32 32-22V-6Q32 0 26 0H-26Q-32 0-32-6Z', '#d08a45') + S('M-18-29l7 10M-2-32l7 11M14-30l6 9', 4.5, '#f6cf96') },
    toaster: { name: 'toaster', fam: 'wide', s: ['empty', 'full'], draw: o => (o.on ? R(-19, -57, 30, 24, 6, '#a8602d') + R(-16, -54, 24, 22, 4, '#f0bc77') : '') + shaded(round(-29, -40, 54, 37, 11), o.c[0]) + R(-22, -41, 38, 4, 2, INK) + R(25, -28, 8, 6, 3, INK) + C(-16, -13, 4, CREAM) + S('M-6-13H14', 3, o.c[1]) + R(-24, -4, 10, 4, 1, INK) + R(10, -4, 10, 4, 1, INK) },
    mill: { name: 'pepper mill', fam: 'tall', draw: () => C(0, -62, 5, GOLD[0]) + shaded('M-10-46C-14-56-6-60 0-60S14-56 10-46Z', WOOD2) + shaded('M-10-44H10C10-34 5-32 5-24S14-12 14-3Q14 0 11 0H-11Q-14 0-14-3C-14-12-5-16-5-24S-10-34-10-44Z', WOOD) },
    pan: { name: 'cooking pot', fam: 'wide', p: 1, s: ['covered', 'uncovered'], draw: o => (o.on ? S('M-9-42q-5-6 0-11t0-10M8-42q-5-6 0-11t0-10', 3, '#8d96bd') : P('M-23-33Q-20-46 0-46T23-33Z', STEEL) + C(0, -48, 4.5, INK)) + S('M-25-24H-33M25-24H33', 7, INK) + body(o, 'M-25-34H25V-8Q25 0 17 0H-17Q-25 0-25-8Z') + (o.on ? E(0, -34, 25, 5.5, o.c[1]) + E(0, -33, 20, 3.4, '#f3a04a') : R(-27, -36, 54, 5, 2.5, STEEL2)) },
    milk: { name: 'milk carton', fam: 'tall', draw: () => R(-13, -64, 26, 7, 1, '#aebcf6') + P('M-13-58H13L18-44H-18Z', '#7383e6') + shaded('M-18-44H18V0H-18Z', '#f7f2ff') + P('M-18-20Q-9-28 0-20T18-20V0H-18Z', COBALT[0]) + C(0, -33, 5, COBALT[0]) },
    pineapple: { name: 'pineapple', fam: 'tall', draw: () => leaf(-2, -38, -42, .75, LEAF2) + leaf(2, -38, 42, .75, LEAF2) + leaf(-1, -38, -18, .9) + leaf(1, -38, 18, .9) + shaded('M0-42C14-42 18-31 18-20S13 0 0 0S-18-9-18-20S-14-42 0-42Z', '#f2ab2c') + S('M-15-30L9-2M-9-39L16-10M4-41L17-27M15-30L-9-2M9-39L-16-10M-4-41L-17-27', 1.8, '#b06a10') },
    cake: { name: 'cake', fam: 'wide', p: 1, draw: o => P('M-6-10H6L10 0H-10Z', STEEL2) + R(-33, -14, 66, 5, 2.5, STEEL) + body(o, 'M-25-39H25V-14H-25Z') + P('M-27-41Q-27-47-20-47H20Q27-47 27-41V-35Q23-29 19-35T10-35T1-35T-8-35T-17-35T-27-35Z', CREAM) + C(0, -52, 6, '#e2432f') + S('M0-57q1-6 6-7', 2, LEAF2) },
    mitt: { name: 'oven mitt', fam: 'tall', p: 1, t: ['thumb on the right', 'thumb on the left'], draw: o => body(o, 'M-17-14V-42C-17-68 13-68 13-42V-34C17-44 31-42 27-31C24-23 18-20 13-14Z') + R(-20, -14, 36, 14, 4, o.c[1]) + S('M-14-7H10', 2, '#ffffff88') },
    jug: { name: 'jug', fam: 'tall', p: 1, t: ['handle on the left', 'handle on the right'], draw: o => S('M-13-49C-34-52-34-16-17-17', 6, o.c[1]) + body(o, 'M-14-58L22-62L15-50C14-42 21-34 21-20C21-6 15 0 9 0H-10C-17 0-22-7-22-20C-22-34-14-42-14-50Z') + P('M-14-58L22-62L16-54Q0-50-14-54Z', o.c[1]) },
    crock: { name: 'jar of spoons', fam: 'tall', p: 1, draw: o => S('M-7-30L-13-52M6-30L14-50', 4, WOOD) + S('M0-30V-54', 4, WOOD2) + E(-14, -57, 6, 8, WOOD) + E(0, -59, 6, 8, WOOD2) + R(9, -64, 10, 16, 3, WOOD) + body(o, 'M-18-36H18L16-3Q16 0 13 0H-13Q-16 0-16-3Z') + R(-20, -38, 40, 6, 3, o.c[1]) },
    lamp: { name: 'lamp', fam: 'tall', t: 1, s: ['off', 'on'], draw: o => (o.on ? P('M8-40L36-40L34 0H-2Z', '#ffdf7a', 'opacity=".75"') : '') + E(-10, -3, 17, 5, o.c[1]) + S('M-10-5L-20-34L4-54', 5, o.c[1]) + C(-20, -34, 4.5, GOLD[1]) + `<g transform="translate(6 -54) rotate(-24)">${P('M-7-7H9L22 12H-12Z', o.c[0])}${E(5, 12, 17, 4.5, o.on ? '#fff0b0' : o.c[1])}</g>` },
    laptop: { name: 'laptop', fam: 'flat', s: ['closed', 'open'], draw: o => o.on ? R(-27, -46, 54, 40, 4, INK) + R(-23, -42, 46, 32, 2, '#aebcf6') + P('M-23-18L-8-30L4-20L12-26L23-16V-10H-23Z', COBALT[0]) + C(12, -34, 4, GOLD[0]) + P('M-28-7H28L34-1Q34 0 32 0H-32Q-34 0-34-1Z', STEEL) : P('M-32-10Q-32-17-27-17H27Q32-17 32-10V-8H-32Z', '#7c86b4') + P('M-34-9H34V-4Q34 0 30 0H-30Q-34 0-34-4Z', '#4d5684') + R(-7, -10, 14, 4, 2, CREAM) },
    books: { name: 'stack of books', fam: 'flat', draw: () => shaded(round(-30, -13, 58, 13, 3), COBALT[0]) + R(8, -10, 20, 7, 0, CREAM) + shaded(round(-26, -26, 56, 13, 3), GOLD[0]) + R(-26, -23, 20, 7, 0, CREAM) + shaded(round(-28, -39, 48, 13, 3), PLUM[0]) + R(2, -36, 18, 7, 0, CREAM) },
    globe: { name: 'globe', fam: 'round', t: 1, draw: () => P('M-15 0Q-14-7 0-7T15 0Z', WOOD2) + S('M0-7V-13', 4, WOOD2) + S('M-13-59A25 25 0 1 0 22-22', 4, GOLD[1]) + C(1, -38, 21, '#5d74ee') + P('M-14-52C-4-56 2-54 2-48S-8-44-7-38S-14-30-18-32C-22-40-19-47-14-52Z', '#5fb58d') + P('M8-46C14-50 19-44 21-38S16-24 10-24S6-32 9-35S3-42 8-46Z', '#5fb58d') },
    pencils: { name: 'cup of pencils', fam: 'tall', p: 1, draw: o => S('M-8-30L-14-56', 6, GOLD[0]) + S('M1-30V-60', 6, CORAL[0]) + S('M9-30L15-54', 6, '#7383e6') + P('M-17-55L-16-64L-10-57Z', '#f6cf96') + P('M-2-60L1-68L4-60Z', '#f6cf96') + P('M12-55L17-63L18-54Z', '#f6cf96') + body(o, 'M-18-37H18V-4Q18 0 14 0H-14Q-18 0-18-4Z') + E(0, -37, 18, 4, o.c[1]) },
    frame: { name: 'photo frame', fam: 'flat', p: 1, draw: o => body(o, round(-24, -60, 48, 60, 4)) + R(-15, -51, 30, 42, 1, '#dfe6ff') + C(6, -41, 5, GOLD[0]) + P('M-15-20L-4-34L5-24L9-28L15-22V-9H-15Z', LEAF) },
    clock: { name: 'clock', fam: 'round', draw: o => S('M-14-6L-19 0M14-6L19 0', 5, INK) + S('M-16-52a8 8 0 0 1 10-7M16-52a8 8 0 0 0-10-7', 9, o.c[1]) + C(0, -28, 26, o.c[0]) + C(0, -28, 20, CREAM) + S('M0-28V-41M0-28L9-22', 3.5, INK) + C(0, -28, 2.6, CORAL[0]) + S('M0-45V-44M17-28H16M0-11V-12M-17-28H-16', 2.5, INK) },
    headphones: { name: 'pair of headphones', fam: 'round', draw: o => S('M-22-20V-32A22 22 0 0 1 22-32V-20', 6, INK) + shaded(round(-31, -28, 15, 26, 6), o.c[0]) + shaded(round(16, -28, 15, 26, 6), o.c[0]) + R(-18, -25, 5, 20, 2, o.c[1]) + R(13, -25, 5, 20, 2, o.c[1]) },
    envelope: { name: 'envelope', fam: 'flat', s: ['closed', 'open'], draw: o => o.on ? P('M-29-38L0-62L29-38Z', '#e2b89c') + R(-22, -54, 44, 40, 2, '#fff') + S('M-15-47H15M-15-40H8', 2.4, '#8d96bd') + P('M-29-38L0-16L29-38V0H-29Z', '#fbdcc8') + S('M-28-1L-7-21M28-1L7-21', 2, '#d59b80') : P(round(-29, -40, 58, 40, 3), '#fbdcc8') + S('M-28-1L-7-19M28-1L7-19', 2, '#d59b80') + P('M-29-38Q-28-40-26-40H26Q28-40 29-38L0-14Z', '#efc2a6') + C(0, -18, 6.5, CORAL[0]) },
    radio: { name: 'radio', fam: 'wide', t: ['dial on the right', 'dial on the left'], draw: o => S('M-18-36L-28-62', 3, STEEL2) + C(-28, -62, 3, STEEL2) + shaded(round(-31, -40, 62, 37, 7), o.c[0]) + R(-25, -33, 28, 23, 4, CREAM) + S('M-20-27H-2M-20-21.500H-2M-20-16H-2', 2.6, o.c[1]) + C(17, -22, 9, CREAM) + S('M17-22L22-27', 3, INK) + R(-23, -4, 9, 4, 1, INK) + R(14, -4, 9, 4, 1, INK) },
    box: { name: 'gift box', fam: 'wide', p: 1, s: ['closed', 'open'], draw: o => { const rib = o.c === GOLD ? CORAL[0] : GOLD[0]; return (o.on ? P('M-20-34L-13-46L-5-37L2-48L9-37L17-45L21-34Z', '#ffd2dc') + `<g transform="translate(-28 -36) rotate(-19)">${R(0, -10, 54, 10, 2, o.c[1])}${R(23, -10, 8, 10, 0, rib)}</g>` : '') + body(o, 'M-24-36H24V0H-24Z') + R(-4, -36, 8, 36, 0, rib) + (o.on ? '' : R(-28, -44, 56, 11, 2, o.c[1]) + R(-4, -44, 8, 11, 0, rib) + S('M0-45C-20-46-16-62 0-46C16-62 20-46 0-45Z', 4, rib)); } },
    camera: { name: 'camera', fam: 'wide', t: ['button on the left', 'button on the right'], draw: o => R(-24, -46, 13, 9, 2, CORAL[1]) + P('M-6-38L-2-47H16L20-38Z', INK) + shaded(round(-31, -40, 62, 40, 6), INK) + R(-31, -30, 62, 20, 0, o.c[0]) + C(5, -20, 16, CREAM) + C(5, -20, 12, '#202f9e') + C(5, -20, 6, INK) + C(1, -25, 3, '#fff') + R(-26, -36, 9, 4, 1, GOLD[0]) },
    piggy: { name: 'piggy bank', fam: 'round', p: 1, t: 1, draw: o => S('M-26-26q-9 0-8-8t6-2', 3, o.c[1]) + S('M-13-6V-3M12-6V-3', 9, o.c[1]) + R(22, -31, 12, 16, 4, o.c[1]) + body(o, 'M-28-25C-28-41-15-47-1-47S27-41 27-25S14-4-1-4S-28-9-28-25Z') + P('M4-43L10-54L20-42Q12-35 4-43Z', o.c[1]) + C(18, -29, 5, CREAM) + C(19, -29, 3, INK) + S('M18-15q4 1 6-3', 2.4, o.c[1]) + R(-15, -47, 14, 3.5, 1.5, INK) + C(-8, -56, 6, GOLD[0]) + C(-8, -56, 3, GOLD[1]) },
    backpack: { name: 'backpack', fam: 'tall', p: 1, draw: o => S('M-8-56q0-9 8-9t8 9', 4, o.c[1]) + R(-28, -26, 10, 22, 5, o.c[1]) + R(18, -26, 10, 22, 5, o.c[1]) + body(o, 'M-22-36C-22-52-14-58 0-58S22-52 22-36V-6Q22 0 16 0H-16Q-22 0-22-6Z') + R(-15, -27, 30, 21, 5, o.c[1]) + S('M-10-20H10', 2.4, GOLD[0]) + C(6, -17, 2.4, GOLD[0]) },
    hat: { name: 'hat', fam: 'flat', draw: o => shaded('M-19-10C-20-30-15-40-6-38Q0-34 6-38C15-40 20-30 19-10Z', o.c[0]) + P('M-19.500-19H19.500L20-9H-20Z', o.c === GOLD ? PLUM[0] : GOLD[0]) + P('M-34-7C-34-14-22-11 0-11S34-14 34-7C34-1 18 0 0 0S-34-1-34-7Z', o.c[1]) },
    boot: { name: 'rain boot', fam: 'tall', p: 1, t: 1, draw: o => body(o, 'M-18-60H8V-26C14-22 28-22 28-10V-5H-18Z') + R(-20, -62, 30, 8, 3, o.c[1]) + P('M-20-6H29V-3Q29 0 26 0H-17Q-20 0-20-3Z', INK) },
    umbrella: { name: 'umbrella', fam: 'tall', p: 1, s: ['closed', 'open'], draw: o => o.on ? S('M0-60V-9Q0-2 6-2T12-9', 4, WOOD2) + S('M0-66V-60', 3.500, WOOD2) + body(o, 'M-34-30C-32-52-16-62 0-62S32-52 34-30Q28-37 22.500-30Q17-37 11.500-30Q6-37 0-30Q-6-37-11.500-30Q-17-37-22.500-30Q-28-37-34-30Z')
      : S('M0-14V0', 3.500, STEEL2) + S('M0-54V-60Q0-67 7-67T14-60', 4.500, WOOD2) + body(o, 'M-4-56H4C9-40 11-26 3-8H-3C-11-26-9-40-4-56Z') + R(-9.500, -33, 19, 5, 2, o.c[1]) },
    vase: { name: 'vase of flowers', fam: 'tall', p: 1, draw: o => { const f = o.c === CORAL || o.c === PLUM ? GOLD[0] : CORAL[0], flower = (x, y) => [0, 72, 144, 216, 288].map(a => C((x + 6 * Math.sin(a * .01745)).toFixed(1), (y - 6 * Math.cos(a * .01745)).toFixed(1), 4.6, f)).join('') + C(x, y, 4, o.c === CORAL || o.c === PLUM ? WOOD2 : GOLD[0]); return S('M0-32L-14-48M0-32V-55M0-32L14-48', 3, LEAF2) + flower(-15, -49) + flower(15, -49) + flower(0, -57) + body(o, 'M-9-36H9C8-28 18-24 18-13C18-4 12 0 8 0H-8C-12 0-18-4-18-13C-18-24-8-28-9-36Z') + R(-11, -38, 22, 5, 2.5, o.c[1]); } },
    handbag: { name: 'handbag', fam: 'wide', p: 1, draw: o => S('M-13-36C-13-62 13-62 13-36', 5, o.c[1]) + body(o, 'M-22-38H22L29-6Q29 0 23 0H-23Q-29 0-29-6Z') + P('M-23-38H23L25-28Q0-16-25-28Z', o.c[1]) + C(0, -22, 4, GOLD[0]) },
    candle: { name: 'candle', fam: 'small', s: ['out', 'lit'], draw: o => (o.on ? E(0, -54, 13, 14, '#ffe9a8') + P('M0-66C9-56 7-46 0-46S-9-56 0-66Z', '#f08a2e') + P('M0-58C4-53 3-47 0-47S-4-53 0-58Z', '#fff0b0') : S('M0-46q-5-6 0-10t0-9', 2.4, STEEL2)) + S('M0-40V-46', 2.500, INK) + shaded(round(-11, -41, 22, 36, 3), CREAM) + P('M-11-34V-38Q-11-41-8-41H8Q11-41 11-38V-27Q8-24 6-29T0-32T-6-33T-11-32Z', '#fbdcc8') + P('M-24-9H24Q22 0 14 0H-14Q-22 0-24-9Z', o.c[0]) + S('M24-6q10-2 7-9t-9 0', 3.500, o.c[1]) },
    basket: { name: 'basket of apples', fam: 'wide', draw: () => S('M-25-26C-24-68 24-68 25-26', 5, WOOD2) + apple(-14, -29) + apple(13, -29) + apple(0, -34, '#8fb243') + shaded('M-29-27H29L23-3Q22 0 19 0H-19Q-22 0-23-3Z', '#dba064') + S('M-26-19H26M-24.500-11H24.500', 2.4, WOOD2) + S('M-15-25L-12-2M0-25V-2M15-25L12-2', 2.4, WOOD2) + R(-31, -30, 62, 6, 3, WOOD2) },
    telephone: { name: 'telephone', fam: 'wide', draw: o => shaded('M-17-36H17L27-5Q28 0 23 0H-23Q-28 0-27-5Z', o.c[0]) + P('M-31-33C-34-48-20-50 0-50S34-48 31-33Q30-30 26-30H19Q16-30 16-34T10-39H-10Q-16-39-16-34T-19-30H-26Q-30-30-31-33Z', o.c[1]) + C(0, -19, 12, CREAM) + C(0, -19, 4.500, o.c[1]) + [0, 60, 120, 180, 240, 300].map(a => C((8 * Math.cos(a * .01745)).toFixed(1), (-19 + 8 * Math.sin(a * .01745)).toFixed(1), 1.7, INK)).join('') },
    shoe: { name: 'sneaker', fam: 'flat', p: 1, t: 1, draw: o => body(o, 'M-31-40Q-22-33-9-40C-4-30 4-22 20-20C31-19 34-14 34-7H-31Z') + P('M20-20C31-19 34-14 34-7H18Q15-15 20-20Z', o.c[1]) + P('M-31-40Q-22-33-9-40L-7-36Q-20-28-31-34Z', o.c[1]) + S('M-5-29l7-6M3-23l6-7M11-19l5-6', 3.4, INK) + R(-33, -8, 68, 8, 4, '#fff') + S('M-30-1.500H32', 3, '#c9a0a0') },
    lantern: { name: 'lantern', fam: 'tall', s: ['off', 'on'], draw: o => S('M-13-50C-13-69 13-69 13-50', 3.500, INK) + P('M-19-46L-9-56H9L19-46Z', o.c[1]) + R(-16, -46, 32, 38, 0, o.on ? '#ffe28a' : '#aeb6da') + (o.on ? P('M0-38C9-27 7-14 0-14S-9-27 0-38Z', '#f08a2e') + P('M0-27C4-22 3-15 0-15S-4-22 0-27Z', '#fff3c4') : R(-4, -20, 8, 12, 1, CREAM)) + S('M-15-46V-8M15-46V-8M0-46V-40', 4, o.c[1]) + shaded(round(-20, -9, 40, 9, 2), o.c[0]) },
    can: { name: 'watering can', fam: 'wide', p: 1, t: 1, draw: o => S('M-12-36C-14-58 14-56 13-36', 5, o.c[1]) + S('M-19-30C-36-32-35-8-20-9', 5, o.c[1]) + P('M14-16L29-42L33-39L20-4H14Z', o.c[1]) + P('M22-43L30-50L37-41L33-35Z', o.c[0]) + body(o, 'M-20-37H17L20-4Q20 0 16 0H-19Q-23 0-23-4Z') + E(-1.500, -37, 18.500, 4.500, o.c[1]) },
    sunflower: { name: 'sunflower', fam: 'tall', p: 1, draw: o => S('M0-26V-46', 4, LEAF2) + leaf(0, -26, -68, .7) + leaf(0, -26, 68, .7) + Array.from({ length: 11 }, (_, i) => `<ellipse cx="0" cy="-13" rx="4" ry="7" fill="${GOLD[0]}" transform="translate(0 -49) rotate(${i * 360 / 11})"/>`).join('') + C(0, -49, 9, '#6b3418') + pot(o) },
    tulips: { name: 'pot of tulips', fam: 'tall', p: 1, draw: o => { const f = o.c === CORAL || o.c === PLUM ? '#7383e6' : '#e85a86', tulip = (x, y) => P(`M${x - 8} ${y - 12}L${x - 4} ${y - 8}L${x} ${y - 14}L${x + 4} ${y - 8}L${x + 8} ${y - 12}V${y - 5}Q${x + 7} ${y + 4} ${x} ${y + 4}T${x - 8} ${y - 5}Z`, f); return S('M-3-26L-14-42M0-26V-50M3-26L14-42', 3, LEAF2) + leaf(-6, -25, -50, .7) + leaf(6, -25, 50, .7) + tulip(-16, -42) + tulip(16, -42) + tulip(0, -51) + pot(o); } },
    cactus: { name: 'cactus', fam: 'tall', p: 1, draw: o => S('M-3-37H-17V-47M4-33H18V-42', 9, LEAF) + S('M0-28V-54', 18, LEAF) + S('M-4-32V-55M4-32V-55', 1.8, '#ffffff66') + C(0, -64, 4.500, '#e85a86') + C(-5, -61, 3.500, '#e85a86') + C(5, -61, 3.500, '#e85a86') + pot(o) },
    birdhouse: { name: 'birdhouse', fam: 'tall', p: 1, draw: o => body(o, 'M-20-6V-40L0-58L20-40V-6Z') + S('M-26-37L0-62L26-37', 7, WOOD2) + C(0, -32, 7.500, INK) + S('M0-18V-15', 3.500, WOOD2) + C(0, -17, 3, WOOD2) + R(-24, -7, 48, 7, 2, WOOD2) },
    gnome: { name: 'garden gnome', fam: 'tall', draw: o => R(-15, -5, 13, 5, 2, INK) + R(2, -5, 13, 5, 2, INK) + shaded('M-17-4C-19-20-13-31 0-31S19-20 17-4Z', o.c === CORAL ? COBALT[0] : o.c[0]) + R(-17, -14, 34, 4, 0, INK) + R(-4, -15, 8, 6, 1, GOLD[0]) + C(0, -37, 10, '#f1c5a3') + P('M-12-39C-13-22-6-17 0-13C6-17 13-22 12-39C8-31 4-32 0-32S-8-31-12-39Z', '#fff8ee') + C(0, -35, 3.500, '#e79a86') + C(-4.500, -39, 1.6, INK) + C(4.500, -39, 1.6, INK) + shaded('M-15-41C-9-46-6-58 3-68C5-56 10-46 15-41Q0-46-15-41Z', '#e2432f') },
    snail: { name: 'snail', fam: 'small', p: 1, t: 1, draw: o => P('M-34 0C-20-8 4-12 14-10C16-20 18-30 26-30S36-20 33-12S24 0 18 0Z', '#eab68e') + S('M24-29L21-41M29-29L33-40', 2.6, '#c48a5e') + C(21, -42, 2.8, INK) + C(33, -41, 2.8, INK) + S('M27-15q3 1 5-2', 2, INK) + body(o, 'M-6-48C10-48 18-37 18-25S9-5-6-5S-28-14-28-27S-19-48-6-48Z') + S('M-6-26q3-5 7 0t-6 10t-15-9t14-15', 3, o.c[1]) },
    bucket: { name: 'bucket', fam: 'wide', p: 1, draw: o => S('M-23-36C-22-64 22-64 23-36', 3.500, STEEL2) + R(-6, -61, 12, 6, 3, WOOD) + body(o, 'M-24-37H24L18-3Q17 0 14 0H-14Q-17 0-18-3Z') + E(0, -37, 25, 5.500, o.c[1]) },
    pumpkin: { name: 'pumpkin', fam: 'round', draw: () => S('M1-38q-1-9 7-12', 6, LEAF2) + E(-17, -20, 15, 18, '#e0752a') + E(17, -20, 15, 18, '#d2661f') + E(0, -20, 15, 20, '#f08a2e') + S('M-9-35q-7 15 0 31M9-35q7 15 0 31', 2, '#b9571a') + leaf(3, -39, 72, .55) },
    bird: { name: 'bird', fam: 'small', t: 1, draw: o => S('M-3-10V-1M7-10V-1M-7 0H1M3 0H11', 2.6, WOOD2) + P('M-14-24L-35-34L-31-16Z', o.c[1]) + shaded('M-22-22C-20-36-6-34 0-40C4-52 24-50 24-35C26-16 14-7 0-7C-14-7-22-13-22-22Z', o.c[0]) + P('M-14-25C-6-31 6-29 8-22C4-13-8-13-14-25Z', o.c[1]) + P('M23-39L35-34L23-31Z', o.c === GOLD ? CORAL[0] : GOLD[0]) + C(15, -38, 2.8, INK) + C(16, -39, 1, '#fff') },
    trowel: { name: 'trowel', fam: 'tall', draw: o => S('M0-48V-28', 5, STEEL2) + shaded('M-12-34Q0-30 12-34C15-18 7-6 0 0C-7-6-15-18-12-34Z', STEEL) + S('M0-28V-12', 2, STEEL2) + shaded(round(-6, -67, 12, 23, 6), o.c[0]) + R(-6, -49, 12, 4, 1, GOLD[1]) },
  };
  for (const id in THINGS) { const t = THINGS[id]; if (t.t === 1) t.t = ['facing right', 'facing left']; }

  /* ---------- settings ---------- */
  const board = (y, face, top, h = 9) => `<rect x="0" y="${y - 3}" width="${W}" height="9" fill="${top}"/><rect x="0" y="${y + 6}" width="${W}" height="${h}" fill="${face}"/>`;
  const under = y => `<rect x="0" y="${y + 15}" width="${W}" height="7" fill="${INK}" opacity=".1"/>`;
  const each = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const last = ys => ys[ys.length - 1];
  const PLACES = [
    { name: 'kitchen', tag: '#fff3e0', things: ['mug', 'teapot', 'jar', 'fruit', 'plant', 'bottle', 'book', 'bread', 'toaster', 'mill', 'pan', 'milk', 'pineapple', 'cake', 'mitt', 'jug', 'crock'],
      draw: ys => R(0, 0, W, H, 0, '#ffe6da') + `<path d="${each(12, i => `M0 ${i * 34 + 10}H${W}`)}${each(12, r => each(7, i => `M${i * 56 + (r % 2) * 28} ${r * 34 - 24}v34`))}" stroke="#fbd1c1" stroke-width="2.5" fill="none"/>`
        + ys.slice(0, -1).map(y => under(y) + `<path d="M34 ${y + 14}v11q0 5-5 5M306 ${y + 14}v11q0 5 5 5" stroke="${WOOD2}" stroke-width="4" fill="none" stroke-linecap="round"/>` + board(y, WOOD2, '#dca273')).join('')
        + R(0, last(ys) + 6, W, H, 0, '#8a1440') + board(last(ys), '#d9c3cb', '#fff3f0') + `<path d="M170 ${last(ys) + 16}V400" stroke="#640c2d" stroke-width="3"/>` },
    { name: 'study', tag: '#ffe3a1', things: ['lamp', 'laptop', 'books', 'globe', 'pencils', 'mug', 'plant', 'frame', 'clock', 'headphones', 'envelope', 'book', 'radio', 'box', 'camera', 'piggy', 'backpack'],
      draw: ys => R(0, 0, W, H, 0, '#d5dcfb') + ys.map((y, i) => { const top = i ? ys[i - 1] + 15 : 0; return R(8, top, W - 16, y - top, 0, '#e8ecff') + each(5, k => R(8 + 32.4 * (2 * k + 1), top, 32.4, y - top, 0, '#dfe5ff')) + `<rect x="8" y="${top}" width="${W - 16}" height="7" fill="#202f9e" opacity=".14"/>` + board(y, '#202f9e', '#5f72ea'); }).join('')
        + R(0, last(ys) + 14, W, H, 0, '#16226f') + R(0, 0, 8, H, 0, '#2d3fc0') + R(W - 8, 0, 8, H, 0, '#2d3fc0') },
    { name: 'hallway', tag: '#fff3e0', things: ['hat', 'boot', 'umbrella', 'vase', 'handbag', 'candle', 'clock', 'frame', 'basket', 'lamp', 'telephone', 'shoe', 'lantern', 'plant', 'box', 'envelope', 'radio'],
      draw: ys => R(0, 0, W, H, 0, '#fbe3c0') + each(9, i => R(i * 40 + 6, 0, 16, H, 0, '#f8d9ad')) + each(9, i => each(6, k => `<path d="M${i * 40 + 34} ${k * 72 + (i % 2) * 36 + 12}q6 8 0 16q-6-8 0-16Z" fill="#eebd83"/>`))
        + ys.slice(0, -1).map(y => under(y) + board(y, '#8a1440', '#c0416a') + each(9, i => `<circle cx="${i * 40 + 10}" cy="${y + 21}" r="3" fill="#8a1440" opacity=".55"/>`)).join('')
        + board(last(ys), '#8a1440', '#c0416a', 60) },
    { name: 'garden', tag: '#fff3e0', things: ['can', 'sunflower', 'tulips', 'cactus', 'birdhouse', 'gnome', 'boot', 'basket', 'snail', 'lantern', 'bucket', 'pumpkin', 'bird', 'hat', 'plant', 'trowel', 'jug'],
      draw: ys => R(0, 0, W, H, 0, '#d6e4ff') + C(292, 34, 20, '#ffe08a') + `<path d="M44 40q4-14 18-10q12-12 22 2q14 0 12 12H40q-6-2 4-4Z" fill="#fff"/><path d="M0 74Q70 38 150 70T340 56V400H0Z" fill="#c3e3cd"/>`
        + ys.map((y, i) => { const top = i ? ys[i - 1] + 15 : 44; return (i ? R(0, top, W, y - top, 0, ['#cfe9d4', '#d8edcf', '#dff0d2'][i - 1]) : '') + each(9, k => `<path d="M${k * 40 + 5} ${y}V${y - 34}q9-9 18 0V${y}Z" fill="#fffaf2" opacity=".6"/>`) + `<rect x="0" y="${y - 23}" width="${W}" height="6" fill="#fffaf2" opacity=".6"/>`; }).join('')
        + ys.map(y => R(0, y - 5, W, 12, 0, '#6fb58a') + `<path d="${each(28, k => `M${k * 12 + 3} ${y - 4}l3-6l3 6`)}" fill="#6fb58a"/>` + R(0, y + 6, W, 9, 0, '#a8663b')).join('') + R(0, last(ys) + 14, W, H, 0, '#7d4526') },
  ];
  const DEFS = ['', '-dark'].map(s => { const f = s ? '#8a1440' : '#ffe9d6'; return `<pattern id="wc-striped${s}" width="12" height="12" patternUnits="userSpaceOnUse"><rect y="1" width="12" height="5.500" fill="${f}"/></pattern><pattern id="wc-dotted${s}" width="13" height="13" patternUnits="userSpaceOnUse"><circle cx="3.200" cy="3.200" r="2.900" fill="${f}"/><circle cx="9.700" cy="9.700" r="2.900" fill="${f}"/></pattern><pattern id="wc-checked${s}" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M0 0h8v8H0ZM8 8h8v8H8Z" fill="${f}"/></pattern>`; }).join('')
    + `<linearGradient id="wc-shade"><stop offset=".74" stop-color="${INK}" stop-opacity="0"/><stop offset=".74" stop-color="${INK}" stop-opacity=".17"/></linearGradient>`;

  /* ---------- a round ---------- */
  const make = (id, c) => { const t = THINGS[id]; return { id, c: c || pick(COLORS), pat: t.p ? pick(PATTERNS) : 'plain', left: !!t.t && Math.random() < .5, on: !!t.s && Math.random() < .5 }; };
  /* Places to stand: three or four rows of two to four, a few more than there are things. */
  const layout = n => {
    const total = n + (n > 13 ? 2 : int(2, 3)), rows = total <= 12 ? 3 : 4, base = Math.floor(total / rows), counts = shuffle(Array.from({ length: rows }, (_, i) => base + (i < total % rows ? 1 : 0)));
    const rowH = (H - 22) / rows, k = Math.min((W - 16) / Math.max(...counts) / 73, (rowH - 24) / 71, 1.55), ys = counts.map((_, i) => rowH * (i + 1) - 9);
    const at = counts.flatMap((m, r) => { const cell = (W - 16) / m, slack = Math.max(0, Math.min(14, (cell - 72 * k) / 2)); return Array.from({ length: m }, (_, i) => ({ row: r, col: i, left: 8 + cell * i, w: cell, top: ys[r] + 17 - rowH, h: rowH, x: 8 + cell * (i + .5) + rand(-slack, slack), y: ys[r] + 3 })); });
    return { at, ys, k };
  };
  const weighted = mix => { let r = Math.random() * Object.values(mix).reduce((a, b) => a + b, 0); for (const k in mix) if ((r -= mix[k]) < 0) return k; return 'swap'; };
  const round1 = (s, not) => {
    const place = pick(PLACES.filter(p => p.name !== not)), lay = layout(s.n), kind = weighted(s.mix), near = Math.random() < s.close;
    const fits = { state: 's', turned: 't', pattern: 'p' }[kind];
    for (;;) {
      const ids = sample(place.things, s.n), rest = place.things.filter(t => !ids.includes(t)), spots = shuffle([...lay.at.keys()]);
      const before = lay.at.map(() => null); ids.forEach((id, i) => before[spots[i]] = make(id));
      const full = spots.slice(0, s.n), gaps = spots.slice(s.n), after = [...before]; let target, from = -1;
      if (kind === 'added') { target = gaps[0]; after[target] = make(pick(rest)); }
      else if (kind === 'moved') {                                 // choose the new place first, so every place is as likely
        target = gaps[0]; const far = i => Math.hypot(lay.at[i].x - lay.at[target].x, lay.at[i].y - lay.at[target].y);
        const byFar = [...full].sort((a, b) => far(a) - far(b)); from = pick(near ? byFar.slice(0, 2) : byFar.slice(-Math.ceil(s.n / 2)));
        after[target] = before[from]; after[from] = null;
      } else {
        const ok = full.filter(i => !fits || THINGS[before[i].id][fits]); if (!ok.length) continue;
        target = ok[0]; const was = before[target];
        if (kind === 'gone') after[target] = null;
        if (kind === 'swap') { const like = rest.filter(t => (THINGS[t].fam === THINGS[was.id].fam) === near); after[target] = make(pick(like.length ? like : rest), near ? was.c : 0); }
        if (kind === 'state') after[target] = { ...was, on: !was.on };
        if (kind === 'turned') after[target] = { ...was, left: !was.left };
        if (kind === 'pattern') after[target] = { ...was, pat: pick(PATTERNS.filter(p => p !== was.pat)) };
      }
      return { place, lay, kind, before, after, target, from };
    }
  };
  const label = (o, p) => { const where = `row ${p.row + 1}, place ${p.col + 1}`; if (!o) return `Empty place, ${where}`; const t = THINGS[o.id], s = `${t.p ? o.pat + ' ' : ''}${t.name}${t.s ? ', ' + t.s[+o.on] : ''}${t.t ? ', ' + t.t[+o.left] : ''}, ${where}`; return s[0].toUpperCase() + s.slice(1); };
  const a = w => (/^[aeiou]/.test(w) ? 'an ' : 'a ') + w;
  const explain = r => {
    const was = r.before[r.target], now = r.after[r.target], t = THINGS[(now || was).id], name = t.name;
    return { gone: `The ${name} was here before.`, added: `The ${name} is new.`, moved: `The ${name} moved here.`, swap: was && `This was ${a(THINGS[was.id].name)}. Now it is ${a(name)}.`, turned: `The ${name} is turned the other way.`,
      state: t.s && was && now && `The ${name} was ${t.s[+was.on]}. Now it is ${t.s[+now.on]}.`, pattern: was && now && `The ${name} was ${was.pat}. Now it is ${now.pat}.` }[r.kind];
  };
  const thing = (o, p, k, more = '') => `<g transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${k.toFixed(3)})" ${more}>${E(0, 0, 30, 3.6, '#2b0f1c33')}<g${o.left ? ' transform="scale(-1 1)"' : ''}>${THINGS[o.id].draw(o)}</g></g>`;
  const scene = (r, set) => `<defs>${DEFS}</defs>${r.place.draw(r.lay.ys)}${r.lay.at.map(p => R((p.x - 9).toFixed(1), p.y + 4.5, 18, 6, 3, r.place.tag)).join('')}${set.map((o, i) => o ? thing(o, r.lay.at[i], r.lay.k) : '').join('')}<rect class="dusk" width="${W}" height="${H}"/>`;
  const fold = side => `<svg class="half ${side}" viewBox="0 0 170 400" preserveAspectRatio="none"><rect width="170" height="400" fill="#e8604c"/>${each(5, i => `<rect x="${i * 34}" width="15" height="400" fill="#c8443b"/><rect x="${i * 34 + 24}" width="4" height="400" fill="#f58b76"/>`)}<rect y="372" width="170" height="9" fill="#ffc23d"/></svg>`;

  document.head.insertAdjacentHTML('beforeend', `<style>
.ex-what-changed .say{min-height:3em;display:grid;align-content:center;text-wrap:balance}@media(min-width:700px){.ex-what-changed .say{min-height:1.5em}}
.ex-what-changed .room{flex:1 1 0;min-height:0;width:100%;max-height:660px;container-type:size;display:grid;place-items:center}
.ex-what-changed .view{position:relative;width:min(100cqw,85cqh);aspect-ratio:340/400;border-radius:18px;overflow:hidden;box-shadow:0 0 0 3px light-dark(#f0b9ae,#7d3350)}
.ex-what-changed .view>svg{position:absolute;inset:0;width:100%;height:100%;display:block}
.ex-what-changed .dusk{fill:light-dark(#0000,#1c0a1326)}
.ex-what-changed .spot{position:absolute;padding:0;min-height:0;background:none;border:0;border-radius:12px;box-shadow:none}
.ex-what-changed .ask .spot::after{content:"";position:absolute;inset:3px 2px;border-radius:12px;border:2px dashed #2b0f1c66}
.ex-what-changed .spot:focus-visible{outline:none}.ex-what-changed .ask .spot:focus-visible::after{border:4px solid #1f35d4;box-shadow:0 0 0 3px #fff,inset 0 0 0 2px #fff}
@media(hover:hover){.ex-what-changed .ask .spot:hover:enabled:not(:focus-visible)::after{border:3px solid #1f35d4;background:#ffffff40}}
.ex-what-changed .cloth{position:absolute;inset:0;pointer-events:none;overflow:hidden}.ex-what-changed .half{position:absolute;top:0;width:50.5%;height:100%}.ex-what-changed .half.l{left:0}.ex-what-changed .half.r{right:0}
.ex-what-changed .cloth .l{animation:wc-l .26s ease-out backwards}.ex-what-changed .cloth .r{animation:wc-r .26s ease-out backwards}
@keyframes wc-l{from{transform:translateX(-101%)}}@keyframes wc-r{from{transform:translateX(101%)}}
.ex-what-changed .cloth.open .l{animation:none;transform:translateX(-101%);transition:transform .26s ease-in}.ex-what-changed .cloth.open .r{animation:none;transform:translateX(101%);transition:transform .26s ease-in}
@media(prefers-reduced-motion:reduce){.ex-what-changed .cloth *{animation:none!important;transition:none!important}}
</style>`);

  Brain.register({
    id: 'what-changed', name: 'What changed?', skill: 'memory',
    blurb: 'Look around a room, then find the one thing that is different.',
    how: ['Take a good look at the scene. A curtain will cover it for a moment.', 'When it opens, one thing is different. Tap it, in your own time.', 'If something is gone, tap the empty place. If something moved, tap where it is now.'],
    keys: 'Arrow keys or Tab to move between places, Enter to choose',
    icon: '<path d="M5 40h38M10 40V24h12v16M22 28q8 0 8 4t-8 4"/><circle cx="35" cy="14" r="8" stroke-dasharray="3 5"/>',
    trials: 10,
    measure: l => { const s = spec(l); return `${s.n} things, ${secs(s.look)} to look, hidden for ${secs(s.gap)}`; },
    async trial(ctx) {
      const s = spec(ctx.level), r = round1(s, ctx.memo.place), { at, k } = r.lay; ctx.memo.place = r.place.name;
      ctx.say(`Take a good look at the ${r.place.name}.`);
      ctx.stage.insertAdjacentHTML('beforeend', `<div class="room"><div class="view" role="group" aria-label="A ${r.place.name} scene"><svg class="scene" viewBox="0 0 ${W} ${H}" aria-hidden="true">${scene(r, r.before)}</svg><div class="spots">${at.map((p, i) => `<button type="button" class="spot" disabled data-hit="${i}" style="left:${p.left / W * 100}%;top:${p.top / H * 100}%;width:${p.w / W * 100}%;height:${p.h / H * 100}%"></button>`).join('')}</div></div></div>`);
      const view = ctx.stage.querySelector('.view'), svg = view.querySelector('.scene'), box = view.querySelector('.spots'), spots = [...box.children];
      const name = set => spots.forEach((b, i) => b.setAttribute('aria-label', label(set[i], at[i])));
      name(r.before); await ctx.flash(s.look);

      box.hidden = true; ctx.say('Keep the picture in mind.');
      view.insertAdjacentHTML('beforeend', `<div class="cloth" aria-hidden="true">${fold('l')}${fold('r')}</div>`); const cloth = view.lastElementChild;
      await ctx.sleep(s.gap);
      svg.innerHTML = scene(r, r.after); name(r.after); box.hidden = false; spots.forEach(b => b.disabled = false);
      view.classList.add('ask'); cloth.classList.add('open'); ctx.say('What changed? If something is gone, tap its empty place.');

      let used = -1; const focused = () => { const i = spots.indexOf(document.activeElement); return i < 0 ? used : i; };      // `used`: a place just ruled out, so the arrows carry on from it
      document.addEventListener('keydown', e => {                  // arrow keys walk between places
        const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], open = spots.filter(b => !b.disabled); if (!dir || !open.length) return;
        e.preventDefault(); const i = focused(); if (i < 0) return open[0].focus();
        const cost = b => { const p = at[spots.indexOf(b)], x = p.left + p.w / 2 - at[i].left - at[i].w / 2, y = p.top - at[i].top; return dir[0] ? (p.row === at[i].row && x * dir[0] > 0 ? Math.abs(x) : Infinity) : y * dir[1] > 0 ? Math.abs(y) * 10 + Math.abs(x) : Infinity; };
        const best = open.reduce((m, b) => cost(b) < cost(m) ? b : m); if (cost(best) < Infinity) best.focus();
      }, { signal: ctx.signal });

      const t0 = performance.now(); let got;
      for (;;) {
        ctx.expect(spots[r.target]);
        got = +(await ctx.input(Object.fromEntries(spots.map((b, i) => [i, { el: b }]).filter(([, v]) => !v.el.disabled)))).value;
        if (r.kind !== 'moved' || got !== r.from) break;
        ctx.say('Yes, it left that place. Now tap where it went.'); used = got; spots[got].disabled = true; spots[got].removeAttribute('data-hit');      // half an answer, so ask for the rest
      }
      const ms = performance.now() - t0, correct = got === r.target;
      view.classList.remove('ask'); spots.forEach(b => b.disabled = true); cloth.remove();
      const p = at[r.target], ring = q => { const w = 80 * k, x = clamp(q.x - w / 2, 7, W - w - 7), y = q.y - 71 * k, box = `x="${x}" y="${y}" width="${w}" height="${76 * k}" rx="${22 * k}" fill="none"`; return `<rect ${box} stroke="#fff" stroke-width="10"/><rect ${box} stroke="#0b6b57" stroke-width="5"/>`; };
      let marks = r.kind === 'gone' ? thing(r.before[r.target], p, k, 'opacity=".45"') : '';
      if (!correct) {
        if (r.from >= 0) { const f = at[r.from], y = q => q.y - 32 * k; marks += `<path d="M${f.x} ${y(f)}L${p.x} ${y(p)}" stroke="#fff" stroke-width="8" stroke-linecap="round"/><path d="M${f.x} ${y(f)}L${p.x} ${y(p)}" stroke="#0b6b57" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 9"/>` + thing(r.after[r.target], p, k); }
        const w = at[got], x = w.x, y = w.y - 30 * k; marks += `<circle cx="${x}" cy="${y}" r="13" fill="#fff"/><path d="M${x - 6} ${y - 6}l12 12m0-12l-12 12" stroke="#b3122e" stroke-width="5" stroke-linecap="round"/>`;
        ctx.say(explain(r));
      }
      svg.insertAdjacentHTML('beforeend', marks + ring(p)); await ctx.sleep(correct ? 450 : 1700);
      return { correct, ms };
    },
  });
  if (Brain.testing) Brain.whatChanged = { THINGS, PLACES, COLORS, GOLD, DEFS, spec, round1, label, explain, thing, scene };      // for generator checks
})();
