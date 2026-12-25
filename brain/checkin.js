/* The check-in: about five minutes of fixed tests that are not among the exercises, plus questions about everyday slips.
   It never adapts, so one check-in can be compared with the next. Four parts, always in the same order:
   words to remember, matching symbols for a minute, numbers backward, then which words were shown. */
(() => {
  'use strict';
  const { makeCtx, util: { sample, shuffle, int } } = Brain;
  const WORDS = 'apple anchor basket bell blanket bottle bridge bucket butter button candle carpet castle chair cherry clock cloud coat copper corner cotton curtain desk dollar drum engine farmer feather fence finger flag flute forest fork garden gate glove grape guitar hammer harbor honey hotel island jacket kettle kitchen ladder lake lemon letter lion lobster magnet marble market meadow mirror mitten mountain needle nickel ocean onion orange oven paint paper pencil pepper piano pillow planet pocket pony potato rabbit ribbon river rocket roof saddle sailor salad scarf shell shoulder silver soap spider spoon stable statue sugar table temple thread tiger tower tractor trumpet tunnel turtle valley velvet violin wagon wallet window winter'.split(' ');
  const SHAPES = ['<path d="M5 5l22 22M27 5L5 27"/>', '<circle cx="16" cy="16" r="11"/>', '<path d="M16 4l13 23H3z"/>', '<path d="M4 16h24M16 4v24"/>', '<path d="M5 5h22v22H5z"/>', '<path d="M4 22L12 8l8 14 8-14"/>', '<path d="M6 5v22h20"/>', '<path d="M27 6A12 12 0 1 0 27 26"/>', '<path d="M6 6h20L6 26h20"/>'];
  const shape = i => `<svg viewBox="0 0 32 32" aria-hidden="true">${SHAPES[i]}</svg>`;
  const ASK = ['Went into a room and forgot why', 'Could not find something you use every day', 'Forgot the name of someone you know', 'Lost the thread of a conversation', 'Missed something that was right in front of you', 'Forgot to do something you had planned'];
  const OFTEN = ['Never', 'Once or twice', 'Some days', 'Most days', 'Every day'];
  const pad = (ctx, extra = '') => { const d = document.createElement('div'); d.className = 'pad'; d.innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button type="button" data-n="${n}">${n}</button>`).join('') + extra; ctx.stage.append(d); return d; };
  /* One press on a number pad, by tap or key. Resolves the digit, 'back', or null once `until` has passed. */
  const press = (ctx, box, until = 0) => ctx.wait(ok => {
    const click = e => { const b = e.target.closest('button'); if (b) ok(b.dataset.n ? +b.dataset.n : 'back'); }, key = e => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; if (/^[1-9]$/.test(e.key)) { e.preventDefault(); ok(+e.key); } else if (e.key === 'Backspace') { e.preventDefault(); ok('back'); } };
    box.addEventListener('click', click); document.addEventListener('keydown', key); const t = until ? setTimeout(() => ok(null), Math.max(0, until - performance.now())) : 0;
    return () => { box.removeEventListener('click', click); document.removeEventListener('keydown', key); clearTimeout(t); };
  });
  const PARTS = [
    { name: 'Remember these words', how: 'Twelve words appear one at a time. Try to hold on to them. You will be asked about them near the end.',
      async run(ctx, memo) {
        memo.words = sample(WORDS, 24); ctx.stage.innerHTML = '<p class="big" role="status"></p>'; const p = ctx.stage.firstChild;
        for (const w of memo.words.slice(0, 12)) { p.textContent = w; await ctx.sleep(2000); p.textContent = ''; await ctx.sleep(350); }
      } },
    { name: 'Match the symbols', how: 'Each symbol has a number, shown at the top. A symbol appears: tap its number. Four to practice, then keep going for one minute at a steady pace.',
      async run(ctx, memo) {
        const key = shuffle(SHAPES.map((_, i) => i)); let last = -1, right = 0, wrong = 0;                             // key[n - 1] is the symbol for number n
        ctx.stage.innerHTML = `<ol class="key">${key.map((s, i) => `<li>${shape(s)}<b>${i + 1}</b></li>`).join('')}</ol><p class="say" role="status">Practice</p><div class="target"></div>`;
        const target = ctx.stage.querySelector('.target'), say = ctx.stage.querySelector('.say'), box = pad(ctx);
        const ask = async until => { let i; do i = int(0, 8); while (i === last); last = i; target.innerHTML = shape(key[i]); ctx.expect(box.children[i]); const v = await press(ctx, box, until); return v === null ? null : v === i + 1; };
        for (let k = 0; k < 4; k++) say.textContent = await ask() ? 'Right' : 'Not that one. Check the top row.';
        target.replaceChildren(); say.textContent = 'Ready? One minute.'; await ctx.sleep(1800); say.textContent = 'Go';
        const until = performance.now() + (ctx.testing ? 3000 : 60000); for (;;) { const ok = await ask(until); if (ok === null) break; if (ok) right++; else wrong++; }
        memo.speed = Math.max(0, Math.round(right - wrong / 8));      // random taps are wrong eight times out of nine, so they come to nothing
      } },
    { name: 'Numbers backward', how: 'Numbers appear one at a time. Then enter them in reverse, last one first. For 2, 5, 9 you would enter 9, 5, 2. It gets longer until it gets too long, which happens to everyone.',
      async run(ctx, memo) {
        let score = 0;
        for (let len = 2; len <= 9; len++) {
          let got = 0;
          for (let k = 0; k < 2; k++) {
            const nums = []; while (nums.length < len) { const n = int(1, 9); if (n !== nums.at(-1)) nums.push(n); }
            ctx.stage.innerHTML = '<p class="big" role="status"></p>'; const p = ctx.stage.firstChild; await ctx.sleep(600);
            for (const n of nums) { p.textContent = n; await ctx.sleep(800); p.textContent = ''; await ctx.sleep(200); }
            ctx.stage.innerHTML = '<p class="say">Now backward, last one first</p><p class="typed" role="status"></p>'; const typed = ctx.stage.querySelector('.typed'), box = pad(ctx, '<button type="button" class="back">Delete</button>'), a = [], want = [...nums].reverse();
            const draw = () => { typed.textContent = nums.map((_, i) => a[i] ?? '·').join(' '); }; draw(); ctx.expect(want.map(n => box.children[n - 1]));
            while (a.length < len) { const v = await press(ctx, box); if (v === 'back') a.pop(); else a.push(v); draw(); }
            if (a.join() === want.join()) { got++; score++; } await ctx.sleep(300);
          }
          if (!got) break;
        }
        memo.span = score;
      } },
    { name: 'Which words did you see?', how: 'Tap every word from the start of this check-in. Twelve of these are from the list. Leave the ones you are not sure about.',
      async run(ctx, memo) {
        const list = shuffle(memo.words), on = new Set();
        ctx.stage.innerHTML = `<div class="words">${list.map(w => `<button type="button" aria-pressed="false">${w}</button>`).join('')}</div><button type="button" class="go">Done</button>`;
        const go = ctx.stage.querySelector('.go'), btns = [...ctx.stage.querySelectorAll('.words button')]; ctx.expect([...btns.filter(b => memo.words.indexOf(b.textContent) < 12), go]);
        await ctx.wait(ok => { btns.forEach(b => b.onclick = () => { const w = b.textContent; if (on.has(w)) on.delete(w); else on.add(w); b.setAttribute('aria-pressed', on.has(w)); }); go.onclick = () => ok(); return () => {}; });
        let s = 0; on.forEach(w => { s += memo.words.indexOf(w) < 12 ? 1 : -1; }); memo.words12 = Math.max(0, s);
      } },
    { name: 'The last two weeks', how: 'Six quick questions about everyday life. There are no wrong answers, and it only works if you are honest with yourself.',
      async run(ctx, memo) {
        let sum = 0;
        for (const [i, q] of ASK.entries()) { ctx.stage.innerHTML = `<p class="say">${i + 1} of ${ASK.length}. In the last two weeks, how often did this happen?</p><p class="ask">${q}</p>`; const r = ctx.choose(OFTEN.map((label, value) => ({ value, label })), { cols: 1 }); ctx.expect(ctx.stage.querySelectorAll('.choice')[1]); sum += (await r).value; }
        memo.slips = sum;
      } },
  ];
  /* What each number means. `up` is the better direction. */
  const MEASURES = [
    { id: 'words', name: 'Words remembered', of: 'of 12, after a few minutes', up: true },
    { id: 'speed', name: 'Symbols matched', of: 'in one minute', up: true },
    { id: 'span', name: 'Number lists reversed', of: 'of 16', up: true },
    { id: 'slips', name: 'Everyday slips', of: 'out of 24, lower is better', up: false },
  ];
  Brain.checkin = { PARTS, MEASURES, makeCtx, result: m => ({ words: m.words12, speed: m.speed, span: m.span, slips: m.slips }) };
})();
