/* SixfoldFace: illustrated people drawn from parts, with expressions that scale from 0 (neutral) to 1. Shared with read-look.js. */
(() => {
  const { pick, sample, shuffle } = Brain.util;
  const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
  const SKIN = ['#fbdcc8', '#f1c5a3', '#dea57a', '#c48a5e', '#a06a45', '#7f4e34', '#5f3a2a'];
  const DARK = ['#1d1518', '#38211b', '#59301f'], FAIR = ['#8a4a24', '#b5522b', '#d9a557'], GREY = ['#9b989f', '#e9e6e6'];
  const CLOTH = ['#1f35d4', '#96103c', '#e8604c', '#0b6b57', '#5b2a6e', '#e2a12e', '#31456f'];
  const blobs = a => a.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('');
  const ring = (cx, cy, rx, ry, r, n, from = 0, to = 360) => blobs(Array.from({ length: n }, (_, i) => { const a = (from + (to - from) * i / (n - 1)) * Math.PI / 180; return [+(cx + rx * Math.cos(a)).toFixed(1), +(cy + ry * Math.sin(a)).toFixed(1), r + (i % 2)]; }));
  const swept = '<path d="M54 100C47 58 70 38 100 38S153 58 146 100C144 84 140 68 128 61Q100 51 72 61C60 68 56 84 54 100Z"/>';
  const curtains = '<path d="M100 40C68 32 44 60 50 114C55 98 57 80 67 70C80 61 95 58 100 46C105 58 120 61 133 70C143 80 145 98 150 114C156 60 132 32 100 40Z"/>';
  const strands = (d, w = 2) => `<g class="t" stroke-width="${w}"><path d="${d}"/></g>`;
  /* Each style: [behind the head, in front of it]. Class t is a texture line in a second tone. */
  const HAIR = {
    parted: ['', '<path d="M54 100C44 58 66 34 104 36C138 36 154 62 146 100C144 88 142 82 137 77C118 78 96 74 82 60C78 72 68 78 62 84C57 90 56 94 54 100Z"/>' + strands('M86 58C104 68 122 70 136 68M92 50C110 58 126 60 138 62')],
    cropped: ['', '<path d="M55 96C50 58 72 42 100 42S150 58 145 96C143 82 139 74 131 69Q100 61 69 69C61 74 57 82 55 96Z"/>'],
    bob: ['<path d="M100 34C56 34 42 66 44 106L43 146Q46 160 64 156L136 156Q154 160 157 146L156 106C158 66 144 34 100 34Z"/>', '<path d="M51 112C46 58 70 36 100 36S154 58 149 112C147 96 145 86 141 77Q100 70 59 77C55 86 53 96 51 112Z"/>' + strands('M84 44C78 54 76 62 76 72M100 42V72M116 44C122 54 124 62 124 72')],
    long: ['<path d="M100 34C54 34 42 70 44 108C45 138 32 160 34 200Q56 210 74 194L126 194Q144 210 166 200C168 160 155 138 156 108C158 70 146 34 100 34Z"/>' + strands('M46 120C46 150 42 170 44 196M154 120C154 150 158 170 156 196'), curtains + strands('M92 48C76 54 62 70 57 92M108 48C124 54 138 70 143 92')],
    afro: ['<ellipse cx="100" cy="82" rx="62" ry="58"/>' + ring(100, 82, 60, 55, 11, 26, -220, 40), '<path d="M53 104C44 56 70 38 100 38S156 56 147 104C145 86 140 76 131 70Q100 60 69 70C60 76 55 86 53 104Z"/>'],
    curls: ['', swept + blobs([[55, 80, 9], [60, 66, 11], [72, 52, 13], [87, 44, 14], [104, 42, 14], [119, 46, 14], [132, 55, 13], [141, 67, 11], [146, 81, 8], [80, 58, 9], [96, 54, 9], [112, 55, 9], [125, 61, 8]]) + strands('M67 58q6-8 12 0M86 46q7-8 13 1M108 46q7-7 13 2M128 59q6-5 10 3M94 58q6-6 12 0')],
    bun: ['<circle cx="100" cy="30" r="20"/>' + strands('M88 28Q100 16 112 28M90 36Q100 26 110 36'), swept + strands('M66 76C72 58 84 48 96 42M134 76C128 58 116 48 104 42M100 40V58')],
    locs: ['<g class="s" stroke-width="12"><path d="M58 76C48 110 48 140 46 168M68 66C54 110 58 150 57 178M142 76C152 110 152 140 154 168M132 66C146 110 142 150 143 178M52 92C40 116 40 130 37 154M148 92C160 116 160 130 163 154"/></g>', swept + '<g class="s" stroke-width="10"><path d="M96 42C74 46 60 66 55 98M88 44C66 54 54 78 50 112M104 42C126 46 140 66 145 98M112 44C134 54 146 78 150 112"/></g>' + strands('M90 48C74 56 64 72 59 92M110 48C126 56 136 72 141 92M99 42V60')],
    braid: ['', curtains + '<ellipse cx="149" cy="118" rx="9" ry="11"/><ellipse cx="152" cy="134" rx="9.5" ry="11"/><ellipse cx="152" cy="150" rx="9.5" ry="11"/><ellipse cx="150" cy="166" rx="9" ry="11"/><ellipse cx="147" cy="181" rx="8" ry="10"/><path d="M141 190h12l1 14q-7 5-14 0Z"/>' + strands('M143 124q8 4 14-3M145 140q8 4 15-3M145 156q8 4 14-3M143 172q8 4 13-3M92 48C76 54 62 70 57 92M108 48C124 54 138 70 143 92')],
    fringe: ['<path d="M56 60C44 96 50 118 58 128L142 128C150 118 156 96 144 60Z"/>', '<path d="M53 106C42 58 68 34 102 36C140 36 156 66 147 108C146 96 142 86 136 80C130 62 118 58 108 56C104 68 86 80 62 82C57 90 55 98 53 106Z"/>' + strands('M110 48C100 62 84 70 66 74M120 48C134 54 142 66 144 82')],
    crown: ['', '<path d="M56 76C49 84 49 100 54 112L59 100C59 92 59 86 62 78ZM144 76C151 84 151 100 146 112L141 100C141 92 141 86 138 78Z"/>'],
    bald: ['', ''],
    quiff: ['', '<path d="M56 98C52 84 54 72 60 64C54 48 74 26 104 28C132 26 154 40 143 66C147 76 148 86 144 98C142 86 140 78 134 71C116 76 88 74 72 66C64 74 58 84 56 98Z"/>' + strands('M74 60C82 44 100 38 122 42M88 64C96 52 112 48 132 54')],
    waves: ['<ellipse cx="100" cy="92" rx="60" ry="58"/>' + ring(100, 104, 56, 52, 15, 18, -190, 10) + blobs([[42, 126, 15], [46, 146, 15], [56, 160, 12], [158, 126, 15], [154, 146, 15], [144, 160, 12]]) + strands('M36 118q8-10 14 2M40 142q8-10 14 2M150 120q8-10 14 0M146 144q8-10 14 0'), curtains + blobs([[54, 82, 9], [61, 67, 10], [74, 54, 10], [146, 82, 9], [139, 67, 10], [126, 54, 10]]) + strands('M55 72q7-8 12 0M70 56q7-8 12 0M118 56q6-8 12 0M133 72q6-8 12 0')],
    scarf: ['<path d="M100 30C54 30 42 66 44 106C44 140 34 160 26 186Q100 214 174 186C166 160 156 140 156 106C158 66 146 30 100 30Z"/>', '<path fill-rule="evenodd" d="M100 32C56 32 45 68 47 106C48 142 58 176 100 184C142 176 152 142 153 106C155 68 144 32 100 32ZM100 58C126 58 139 74 139 100C139 132 124 CHIN 100 CHINS61 132 61 100C61 74 74 58 100 58Z"/><path d="M52 138C66 168 104 178 150 148C150 176 128 196 88 194C64 184 52 164 52 138Z"/>' + strands('M66 160C88 178 118 178 146 160M70 172C92 186 116 186 138 176M60 62C72 44 90 38 108 40')],
    wrap: ['', '<path d="M53 88C44 50 66 24 102 24C140 24 156 52 147 88Q100 54 53 88Z"/><path d="M84 40C82 18 98 6 110 16C124 8 134 22 122 36C116 46 96 50 84 40Z"/>' + strands('M58 76C70 58 86 48 106 44M66 80C84 62 112 56 132 48M90 38C98 30 108 24 118 26M142 78C136 62 124 50 112 44')],
  };
  const STYLES = Object.keys(HAIR);
  const person = (hair = pick(STYLES), skin = pick(SKIN)) => {
    const covered = hair === 'scarf' || hair === 'wrap', age = hair === 'crown' ? pick([1, 2]) : pick([0, 0, 1, 1, 2]), pale = SKIN.indexOf(skin) < 3;
    const tone = age === 2 ? pick(GREY) : pick(pale ? [...DARK, ...FAIR] : DARK.slice(0, SKIN.indexOf(skin) > 5 ? 1 : SKIN.indexOf(skin) > 4 ? 2 : 3)), short = ['parted', 'cropped', 'curls', 'crown', 'bald', 'quiff', 'bun', 'locs', 'afro'].includes(hair);
    return { hair, skin, age, tone, cloth: pick(CLOTH), fabric: pick(CLOTH), neck: hair === 'scarf' ? 'crew' : pick(['crew', 'collar', 'vee']), wide: pick([.95, 1, 1.05]), jaw: pick([-4, 1, 6]), nose: pick([0, 1, 2]), iris: pick(pale ? ['#4a2a1a', '#6b4a22', '#2f5f8f', '#3f6b4b'] : ['#2c1a14', '#4a2a1a']),
      glasses: Math.random() < .3 ? pick(['round', 'square']) : '', beard: !covered && short && Math.random() < .5 ? pick(['full', 'full', 'moustache', 'stubble', 'goatee']) : '', freckles: pale && age < 2 && Math.random() < .25, studs: !covered && Math.random() < .3 };
  };
  /* A group in which nobody shares a hair style, and skin tones repeat as little as possible. */
  const group = n => { const styles = sample(STYLES, n), skins = shuffle(SKIN); return styles.map((h, i) => person(h, skins[i % skins.length])); };

  /* Brows: bi/bo lift of inner/outer end (up is negative), ba arch, bx pinch. Eyes: up/lo lid height, sl slant, pu pupil, gz gaze.
     Mouth: mw half width, mc corners, mt/mb inner edges of the lips, ro roundness, li lip fullness, sk sneer, tt/tb teeth. fo cheek fold, wr nose wrinkle, fr frown lines, fh forehead lines. */
  const CALM = { bi: 0, bo: 0, ba: 4, bx: 0, up: 8, lo: 5, sl: 0, pu: 1, gz: 0, mw: 17, mc: -1.5, mt: 0, mb: 0, ro: 0, li: 1, sk: 0, tt: 0, tb: 0, fo: 0, wr: 0, fr: 0, fh: 0 };
  const LOOK = {
    happy: { bi: -2, bo: -1, ba: 6, up: 7, lo: -2, mw: 26, mc: -9, mt: 0, mb: 13.5, ro: .2, li: .8, tt: 1, fo: 1 },
    sad: { bi: -10, bo: 6, ba: 0, bx: 2, up: 6, lo: 5, sl: 5, gz: 2.5, mw: 15, mc: 8, mt: -2, mb: -2, li: 1.25, fh: .35 },
    angry: { bi: 11, bo: -5, ba: 0, bx: 5, up: 7, lo: 3, sl: -6, mw: 16, mc: 5, mt: -1, mb: -1, li: .35, fr: 1, fo: .3 },
    surprised: { bi: -11, bo: -9, ba: 9, up: 14, lo: 9, pu: .8, mw: 10, mc: 5, mt: -5, mb: 18, ro: 1, li: .9, fh: 1 },
    afraid: { bi: -12, bo: 1, ba: -1, bx: 3, up: 14, lo: 5, sl: 2, pu: .6, mw: 26, mc: 6, mt: 0, mb: 10, ro: .75, li: .6, tt: 1, tb: 1, fh: .5 },
    disgusted: { bi: 7, bo: 3, ba: 2, bx: 3, up: 4, lo: 0, mw: 18, mc: 7, mt: -8, mb: 2, ro: .4, li: .9, sk: 5, tt: 1, fo: 1, wr: 1 },
    calm: {},
  };
  let uid = 0;
  const draw = (p, look = 'calm', amount = 1) => {
    const e = { ...CALM }; for (const k in LOOK[look]) e[k] += (LOOK[look][k] - CALM[k]) * amount;
    const id = 'sf' + ++uid, sh = mix(p.skin, '#4a1420', .24), line = mix(p.skin, '#30101c', .5), lip = SKIN.indexOf(p.skin) > 3 ? mix(p.skin, '#e8737c', .5) : mix(p.skin, '#a02440', .42), covered = p.hair === 'scarf' || p.hair === 'wrap';
    const hc = covered ? p.fabric : p.tone, brow = mix(p.tone, '#30161a', p.age === 2 ? .35 : .15), hair2 = mix(hc, hc < '#5' ? '#ffffff' : '#200a12', hc < '#5' ? .22 : .25), hs = mix(hc, '#200a12', .16);
    const drop = Math.max(0, e.mb - 6) * .5, ch = 162 + drop, j = p.jaw, face = o => `M${57 - o} 92C${57 - o} 116 ${61 - j - o} 138 ${80 - j - o} ${152 + drop + o * .6}Q${90 - j * .5} ${ch + o} 100 ${ch + o}T${120 + j + o} ${152 + drop + o * .6}C${139 + j + o} 138 ${143 + o} 116 ${143 + o} 92`;
    const eye = s => { // s is -1 for the left eye and 1 for the right
      const x = 100 + s * 20, a = x - s * 12, b = x + s * 13, y = 101, yb = y - 1 + Math.max(0, e.sl) * .35, ia = y + 1.5, ui = y - e.up * 1.33 - e.sl, uo = y - e.up * 1.33 + e.sl, lo = y + e.lo * 1.33;
      const lid = `M${a} ${ia}C${x - s * 7} ${ui} ${x + s * 7} ${uo} ${b} ${yb}`, shape = lid + `C${x + s * 7} ${lo} ${x - s * 7} ${lo} ${a} ${ia}Z`, r = 6.6;
      const bx = x - s * 13 - s * e.bx, by = 81.5 + e.bi, ox = x + s * 16, oy = 84 + e.bo, bm = (by + oy) / 2 - e.ba * 1.6;
      return `<clipPath id="${id}${s}"><path d="${shape}"/></clipPath><path d="${shape}" fill="#fffaf6"/><g clip-path="url(#${id}${s})"><circle cx="${x}" cy="${y - .5 + e.gz}" r="${r}" fill="${p.iris}"/><circle cx="${x}" cy="${y - .5 + e.gz}" r="${3.2 * e.pu}" fill="#120a0c"/><circle cx="${x + 2.4}" cy="${y - 3 + e.gz}" r="1.6" fill="#fff"/></g><path d="${lid}" class="l" stroke="#25121a" stroke-width="2.8"/><path d="M${a + s * 3} ${ui + e.up * .33 - 2}Q${x + s * 2} ${(ui + uo) / 2 - 2} ${b} ${yb - 5}" class="l" stroke="${line}" stroke-width="1.4" opacity=".5"/>
        ${e.lo < 3 ? `<path d="M${a + s * 2} ${y + 7}Q${x} ${y + 11} ${b - s} ${y + 6}" class="l" stroke="${line}" stroke-width="1.6" opacity="${.5 * amount}"/>` : ''}${p.age === 2 ? `<path d="M${a + s * 3} 111Q${x} 116 ${b - s * 2} 111M${b + s * 3} 98l${s * 5}-3M${b + s * 3} 102l${s * 5} 1" class="l" stroke="${line}" stroke-width="1.4" opacity=".45"/>` : ''}
        <path d="M${bx} ${by}Q${x + s * 2} ${bm} ${ox} ${oy}" class="l" stroke="${brow}" stroke-width="${p.age === 2 ? 4.4 : 5.2}"/>`;
    };
    const M = 139, xl = 100 - e.mw, xr = 100 + e.mw, yl = M + e.mc - e.sk * .4, yr = M + e.mc + e.sk * .4, k = .45 + .5 * e.ro;
    const curve = (mid, back) => { const Y = (8 * (M + mid) - (yl + yr)) / 6, a = 100 - e.mw * k, b = 100 + e.mw * k, s = mid < 0 ? e.sk * .5 : 0; return back ? `C${b} ${Y + s} ${a} ${Y - s} ${xl} ${yl}` : `C${a} ${Y - s} ${b} ${Y + s} ${xr} ${yr}`; };
    const start = `M${xl} ${yl}`, top = start + curve(e.mt), hole = top + curve(e.mb, 1) + 'Z', open = e.mb - e.mt;
    const lips = `${start}${curve(e.mt - 4.2 * e.li)}${curve(e.mb + 5.4 * e.li, 1)}Z`;
    const nose = ['M100 104C99 112 93 118 94 121Q97 125 103 123', 'M96 104C95 113 90 119 92 122Q100 127 108 122', 'M103 102C105 111 108 117 105 121Q100 125 95 122'][p.nose];
    const beard = !p.beard ? '' : p.beard === 'stubble' ? `<path d="${face(0)}C140 118 130 126 118 126Q100 121 82 126C70 126 60 118 57 92Z" fill="${p.tone}" opacity=".26"/>`
      : `<g fill="${brow}">${p.beard === 'full' ? `<path d="${face(3)}L141 92C140 116 132 127 118 128Q100 122 82 128C68 127 60 116 59 92Z"/>` : p.beard === 'goatee' ? `<path d="M78 136Q80 128 100 127Q120 128 122 136L119 ${152 + drop}Q114 ${168 + drop} 100 ${168 + drop}T81 ${152 + drop}Z"/>` : ''}${p.beard === 'moustache' ? '<path d="M100 127C92 122 80 128 74 138C84 139 94 137 100 133C106 137 116 139 126 138C120 128 108 122 100 127Z"/>' : ''}</g>`;
    const top2 = mix(p.cloth, '#200a12', .25), neckline = { crew: `<path d="M74 180Q100 206 126 180" class="l" stroke="${top2}" stroke-width="6"/>`, vee: `<path d="M78 178L100 208L122 178Z" fill="${p.skin}"/><path d="M77 178L100 209L123 178" class="l" stroke="${top2}" stroke-width="5"/>`, collar: `<path d="M78 172L100 196L84 208L68 180ZM122 172L100 196L116 208L132 180Z" fill="${mix(p.cloth, '#ffffff', .75)}" stroke="${top2}" stroke-width="1.5"/>` }[p.neck];
    const gl = p.glasses === 'round' ? '<circle cx="79" cy="102" r="16.5"/><circle cx="121" cy="102" r="16.5"/>' : '<rect x="61" y="88" width="35" height="27" rx="7"/><rect x="104" y="88" width="35" height="27" rx="7"/>';
    return `<svg class="sf" viewBox="0 0 200 210" aria-hidden="true"><style>.sf .l,.sf .t path,.sf .s path{fill:none;stroke-linecap:round;stroke-linejoin:round}</style><clipPath id="${id}c"><rect width="200" height="210" rx="22"/></clipPath><g clip-path="url(#${id}c)"><rect width="200" height="210" fill="#c8cffb"/><circle cx="100" cy="112" r="88" fill="#dfe3ff"/>
      <g fill="${hs}" stroke="${hair2}" stroke-width="0">${HAIR[p.hair][0].replaceAll('class="s"', `stroke="${hs}" class="s"`)}</g>
      <path d="M22 212C24 188 52 184 78 176L122 176C148 184 176 188 178 212Z" fill="${p.cloth}"/><path d="M80 140L78 178Q100 202 122 178L120 140Z" fill="${p.skin}"/><path d="M80 148Q100 ${182 + drop} 120 148V164Q100 ${190 + drop} 80 164Z" fill="${sh}"/>${neckline}
      <g transform="translate(100 0) scale(${p.wide} 1) translate(-100 0)">${p.hair === 'scarf' ? '' : `<ellipse cx="55" cy="105" rx="8" ry="12" fill="${p.skin}"/><ellipse cx="145" cy="105" rx="8" ry="12" fill="${p.skin}"/><path d="M52 100q5 2 3 9M148 100q-5 2-3 9" class="l" stroke="${sh}" stroke-width="2"/>${p.studs ? '<circle cx="54" cy="117" r="3.2" fill="#f2c14b"/><circle cx="146" cy="117" r="3.2" fill="#f2c14b"/>' : ''}`}
      <path d="${face(0)}C143 62 126 47 100 47S57 62 57 92Z" fill="${p.skin}"/><g fill="#e2473f" opacity="${.13 + .1 * e.fo}"><ellipse cx="71" cy="120" rx="10" ry="7"/><ellipse cx="129" cy="120" rx="10" ry="7"/></g>
      ${p.freckles ? `<g fill="#a8562f" opacity=".6">${blobs([[69, 116, 1.3], [75, 119, 1.3], [81, 116, 1.3], [73, 124, 1.2], [119, 116, 1.3], [125, 119, 1.3], [131, 116, 1.3], [127, 124, 1.2]])}</g>` : ''}${beard}
      <g class="l" stroke="${line}">${p.age ? `<path d="M80 126Q74 131 73 138M120 126Q126 131 127 138" stroke-width="1.6" opacity="${p.age === 2 ? .45 : .22}"/>` : ''}<path d="M86 123Q76 128 73 ${140 + e.mc * .4}M114 123Q124 128 127 ${140 + e.mc * .4}" stroke-width="2.2" opacity="${.75 * e.fo}"/>
      <path d="M94 ${88 + e.wr * 3}l-1-9M106 ${88 + e.wr * 3}l1-9" stroke-width="2.2" opacity="${.8 * e.fr}"/><path d="M93 99l7 4 7-4M92 106l8 4 8-4M89 118q-5-1-5 5M111 118q5-1 5 5" stroke-width="2" opacity="${.8 * e.wr}"/>${['scarf', 'bob', 'wrap'].includes(p.hair) ? '' : `<path d="M82 ${70 - e.fh}Q100 ${66 - e.fh * 2} 118 ${70 - e.fh}M86 ${76 - e.fh * 2}Q100 ${73 - e.fh * 3} 114 ${76 - e.fh * 2}" stroke-width="1.7" opacity="${Math.max(.6 * e.fh, p.age === 2 ? .3 : 0)}"/>`}</g>
      <g transform="translate(0 ${-3 * e.wr})"><path d="${nose}" class="l" stroke="${line}" stroke-width="2.6" opacity=".8"/></g>
      <path d="${lips}" fill="${lip}"/><clipPath id="${id}m"><path d="${hole}"/></clipPath>${open > .4 ? `<path d="${hole}" fill="#4a0f1e"/><g clip-path="url(#${id}m)"><ellipse cx="100" cy="${M + e.mb + 3}" rx="${e.mw * .6}" ry="${Math.min(7, open * .45)}" fill="#d9596a"/><path d="${top}" class="l" stroke="#fffaf6" stroke-width="${Math.min(11, open * 1.1) * e.tt}"/>${e.tb > .05 ? `<path d="${start}${curve(e.mb)}" class="l" stroke="#fffaf6" stroke-width="${Math.min(7, open * .7) * e.tb}"/>` : ''}</g>` : ''}<path d="${open > .4 ? hole : top}" class="l" stroke="${mix(p.skin, '#30060f', .72)}" stroke-width="${open > .4 ? 1.6 : 2.6}"/>
      ${p.hair === 'bald' || p.hair === 'crown' ? '<path d="M80 60Q90 53 104 54" class="l" stroke="#fff" stroke-width="4" opacity=".35"/>' : ''}
      ${eye(-1)}${eye(1)}<g fill="${hc}" stroke="${hair2}" stroke-width="0">${HAIR[p.hair][1].replaceAll('CHIN', 159 + drop * 1.5).replaceAll('class="s"', `stroke="${hc}" class="s"`)}</g>
      ${p.glasses ? `<g class="l" stroke="${p.skin < '#9' ? '#f6d9c9' : '#3a1226'}" stroke-width="2.6"><g class="l">${gl}</g><path d="M95.500 100Q100 96 104.500 100M62 99L56 97M138 99L144 97"/></g>` : ''}</g></g></svg>`;
  };
  window.SixfoldFace = { draw, person, group, LOOKS: Object.keys(LOOK), CLOTH, STYLES };
})();

/* Memory for people: meet a group one by one, then put the right name or fact to a face. */
(() => {
  const { lerp, geo, pick, sample, shuffle, mean } = Brain.util, Face = window.SixfoldFace;
  document.head.insertAdjacentHTML('beforeend', `<style>
.ex-name-faces .who{position:relative;flex:1 1 0;min-height:110px;max-height:340px;width:100%;display:grid;place-items:center}.ex-name-faces .who svg{position:absolute;inset:0;width:100%;height:100%}
.ex-name-faces .tag2{text-align:center;min-height:96px;flex:none}.ex-name-faces .tag2 b{display:block;font:700 38px/1.2 Gabarito,Figtree,system-ui,sans-serif}.ex-name-faces .tag2 span{font-size:21px}
.ex-name-faces .choices{gap:8px}.ex-name-faces .choice{min-height:52px;padding:4px 6px;line-height:1.15}.ex-name-faces .gap{display:flex;gap:14px}.ex-name-faces .gap i{width:14px;height:14px;border-radius:50%;background:var(--accent)}
@media(max-width:480px){.ex-name-faces .choice{font-size:17px}.ex-name-faces .choice kbd{top:0;right:5px;font-size:12px}}</style>`);
  // One family of look-alike names per initial, from many places and mostly used by anyone.
  const NAMES = [['Amari', 'Amara', 'Amani'], ['Casey', 'Carey', 'Corey'], ['Dana', 'Dara', 'Dani'], ['Esra', 'Ezra', 'Eden'], ['Hana', 'Haru', 'Hani'], ['Ilya', 'Ilka', 'Ilan'], ['Jamie', 'Janne', 'Jaya'], ['Kiran', 'Kieran', 'Kiri'], ['Lior', 'Lian', 'Lio'], ['Marin', 'Marlo', 'Maris'], ['Noa', 'Noor', 'Nori'], ['Remi', 'Rami', 'Ravi'], ['Sasha', 'Santi', 'Sami'], ['Temi', 'Tomi', 'Toma'], ['Wren', 'Wynn', 'Wen'], ['Yuki', 'Yuri', 'Yumi'], ['Zola', 'Zuri', 'Ziya']];
  const FACTS = ['keeps bees', 'plays the cello', 'bakes rye bread', 'mends clocks', 'grows chillies', 'swims at dawn', 'collects maps', 'drives a tram', 'sings in a choir', 'paints birds', 'fixes bicycles', 'builds kites', 'knits socks', 'teaches chess', 'walks two dogs', 'sails a dinghy', 'makes pottery', 'studies moths', 'can juggle', 'speaks Welsh', 'repairs radios', 'folds paper cranes', 'writes crosswords', 'climbs hills', 'loves snooker', 'rides a unicycle', 'plants trees', 'reads poetry', 'has a parrot', 'dances tango'];
  const spec = l => { const n = Math.round(lerp(l, 2, 7)); return { n, ms: geo(l, 3800, 2400), gap: geo(l, 1200, 3000), alike: l < 6 ? 0 : Math.min(l < 16 ? n - 1 : n, Math.round(lerp(l, 0, 7))), facts: l > 3, ask: n < 3 ? 1 : n < 6 ? 2 : 3, change: l > 8 }; };
  const names = (n, alike, used) => { // `alike` people share their name's family with someone else
    const out = [], fams = shuffle(NAMES.filter(f => !f.some(x => used.includes(x))));
    for (let i = 0; out.length < n; i++) { const left = alike - out.length; out.push(...sample(fams[i], left < 2 ? 1 : left === 4 ? 2 : Math.min(3, left))); }
    return shuffle(out);
  };
  Brain.register({
    id: 'name-faces', name: 'Meet and greet', skill: 'people',
    blurb: 'Meet a few people, then remember who is who.',
    how: ['You meet a small group, one person at a time. Each has a name and a fact.', 'After a short pause a face comes back.', 'Pick that person\'s name. Later on you may be asked for the fact instead.'],
    keys: 'Number keys pick an answer',
    icon: '<circle cx="18" cy="17" r="8"/><path d="M4 41c1-9 6-13 14-13s13 4 14 13"/><path d="M31 9h13v10h-6l-4 4v-4h-3z"/>',
    trials: 8,
    measure: l => { const s = spec(l); return `${s.n} people, ${(s.ms / 1000).toFixed(1)} seconds each, ${s.facts ? 'names and facts' : 'names only'}${s.alike > 1 ? `, ${s.alike < s.n ? 'some' : 'all'} names alike` : ''}`; },
    async trial(ctx) {
      const s = spec(ctx.level), used = ctx.memo.used || [], nm = names(s.n, s.alike, used), fc = sample(FACTS.filter(f => !used.includes(f)), s.n);
      const people = Face.group(s.n).map((face, i) => ({ face, name: nm[i], fact: fc[i] })); ctx.memo.used = [...nm, ...fc];
      const task = s.facts ? 'Learn each name and fact' : 'Learn each name';
      const who = document.createElement('div'), under = document.createElement('div'); who.className = 'who';
      ctx.say(task); ctx.stage.append(who, under);
      for (const [i, p] of people.entries()) {
        ctx.say(`${task} (${i + 1} of ${s.n})`);
        who.innerHTML = Face.draw(p.face); under.className = 'tag2'; under.innerHTML = `<b>${p.name}</b><span>${p.fact}</span>`;
        await ctx.flash(s.ms); who.innerHTML = ''; under.innerHTML = ''; await ctx.sleep(250);
      }
      ctx.say('Keep them in mind'); who.innerHTML = '<div class="gap"><i></i><i></i><i></i></div>'; await ctx.sleep(s.gap);
      const times = [];
      for (const [i, p] of sample(people, s.ask).entries()) {
        const kind = s.facts && Math.random() < .5 ? 'fact' : 'name';
        ctx.say(kind === 'name' ? 'Who is this?' : 'Which fact goes with this person?');
        who.innerHTML = Face.draw(s.change ? { ...p.face, cloth: pick(Face.CLOTH.filter(c => c !== p.face.cloth)) } : p.face); under.className = ''; under.style.display = 'contents'; under.innerHTML = '';
        const r = await ctx.choose(shuffle(people).map(q => ({ value: q[kind], label: q[kind] })), { correct: p[kind], cols: kind === 'name' && s.n > 4 ? 3 : 2, into: under });
        times.push(r.ms);
        if (!r.ok) { ctx.say(`This is ${p.name}, who ${p.fact}.`); await ctx.sleep(1500); return { correct: false, ms: mean(times) }; }
        if (i < s.ask - 1) await ctx.sleep(450);
      }
      return { correct: true, ms: mean(times) };
    },
  });
})();
