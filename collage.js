/* ===== Paper-cut scrapbook collage (background) + film reel ===== */
(() => {
  const WHITE = '#fffdf8';
  const HEART = 'M60 100 C18 68 4 46 4 30 C4 14 17 5 31 5 C43 5 54 12 60 24 C66 12 77 5 89 5 C103 5 116 14 116 30 C116 46 102 68 60 100Z';
  const STAR = 'M30 0 C33 20 40 27 60 30 C40 33 33 40 30 60 C27 40 20 33 0 30 C20 27 27 20 30 0Z';
  const INK = '#b3243f';
  // Fixed seed so every reload puts stickers and photos in the EXACT same spots
  let _seed = 20261225;
  const resetSeed = (s = 20261225) => { _seed = s >>> 0; };
  const sRand = () => {
    _seed = (_seed + 0x6D2B79F5) >>> 0;
    let t = Math.imul(_seed ^ (_seed >>> 15), 1 | _seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const sRange = (a, b) => a + sRand() * (b - a);
  const sPick = arr => arr[Math.floor(sRand() * arr.length)];
  const shuffle = a => a.map(v => [sRand(), v]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
  const oval = (cx, cy, rx, ry) => `M${cx - rx} ${cy} a${rx} ${ry} 0 1 0 ${rx * 2} 0 a${rx} ${ry} 0 1 0 ${-rx * 2} 0`;
  const blob = (cx, cy, r, n = 52, amp = 2.4) => {            // wobbly circle (wax seal edge)
    let d = '';
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, rr = r + Math.sin(a * 7) * amp * .7 + sRange(-amp, amp) * .5;
      d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * rr).toFixed(1)} ${(cy + Math.sin(a) * rr).toFixed(1)}`;
    }
    return d + 'Z';
  };

  /* ---------- Paper-cut SVG sticker: white torn rim behind, coloured paper on top ---------- */
  function sticker(vb, shapes, details = '', rim = 6) {
    const back = shapes.map(s => `<path d="${s.d}" ${s.tf ? `transform="${s.tf}"` : ''}/>`).join('');
    const front = shapes.map(s => `<path d="${s.d}" fill="${s.fill}" ${s.tf ? `transform="${s.tf}"` : ''}/>`).join('');
    return `<svg viewBox="-10 -10 ${vb[0] + 20} ${vb[1] + 20}" aria-hidden="true">
      <g fill="${WHITE}" stroke="${WHITE}" stroke-width="${rim * 2}" stroke-linejoin="round" filter="url(#rough)">${back}</g>
      <g filter="url(#rough2)">${front}${details}</g></svg>`;
  }
  const inset = (k, cx = 60, cy = 52) => `translate(${cx} ${cy}) scale(${k}) translate(${-cx} ${-cy})`;
  const doodle = (vb, inner) => `<svg viewBox="0 0 ${vb[0]} ${vb[1]}" aria-hidden="true"><g filter="url(#rough2)" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">${inner}</g></svg>`;

  /* ---------- The sticker designs (all drawn here, nothing to download) ---------- */
  const DECOR = [
    { w: 118, svg: () => sticker([120, 105], [{ d: HEART, fill: '#e8667f' }],
        `<path d="${HEART}" fill="none" stroke="#b3203f" stroke-width="4" stroke-dasharray=".1 7.5" stroke-linecap="round" transform="${inset(.86)}"/>
         <text x="60" y="46" text-anchor="middle" font-family="Caveat,cursive" font-weight="700" font-size="22" fill="#fff">Happy</text>
         <text x="60" y="68" text-anchor="middle" font-family="Caveat,cursive" font-weight="700" font-size="19" fill="#fff">Birthday</text>`) },
    { w: 104, svg: () => sticker([120, 105], [{ d: HEART, fill: 'url(#ging-red)' }],
        `<path d="${HEART}" fill="none" stroke="#b3203f" stroke-width="2.5" stroke-dasharray="6 4" transform="${inset(.9)}"/>`) },
    { w: 96, svg: () => sticker([120, 105], [{ d: HEART, fill: 'url(#pinkGrad)' }],
        `<path d="${HEART}" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="2.5" stroke-dasharray="5 4" transform="${inset(.84)}"/>
         <path d="${oval(36, 26, 14, 7)}" fill="#fff" opacity=".45" transform="rotate(-30 36 26)"/>`) },
    { w: 70, svg: () => sticker([120, 105], [{ d: HEART, fill: '#f6b6c6' }],
        `<path d="${HEART}" fill="none" stroke="#e8667f" stroke-width="3" stroke-dasharray=".1 7" stroke-linecap="round" transform="${inset(.85)}"/>`) },
    { w: 78, svg: () => sticker([100, 100], [{ d: blob(50, 50, 42), fill: 'url(#sealRed)' }],
        `<circle cx="50" cy="50" r="29" fill="none" stroke="rgba(0,0,0,.28)" stroke-width="2.5"/>
         <path d="${HEART}" fill="rgba(0,0,0,.3)" transform="translate(51.5 53.5) scale(.34) translate(-60 -52)"/>
         <path d="${HEART}" fill="rgba(255,190,200,.55)" transform="translate(50 52) scale(.34) translate(-60 -52)"/>
         <path d="${oval(36, 30, 10, 5)}" fill="#fff" opacity=".25" transform="rotate(-35 36 30)"/>`, 4) },
    { w: 66, svg: () => sticker([100, 100], [{ d: blob(50, 50, 42), fill: 'url(#sealGold)' }],
        `<circle cx="50" cy="50" r="29" fill="none" stroke="rgba(90,60,10,.35)" stroke-width="2.5"/>
         <path d="${HEART}" fill="rgba(90,60,10,.35)" transform="translate(51.5 53.5) scale(.34) translate(-60 -52)"/>
         <path d="${HEART}" fill="rgba(255,240,190,.7)" transform="translate(50 52) scale(.34) translate(-60 -52)"/>`, 4) },
    { w: 116, svg: () => sticker([110, 90], [
        { d: 'M55 45 C38 12 8 8 8 32 C8 56 36 62 55 45Z', fill: 'url(#ging-gold)' },
        { d: 'M55 45 C72 12 102 8 102 32 C102 56 74 62 55 45Z', fill: 'url(#ging-gold)' },
        { d: 'M50 48 L32 84 L48 77 L54 88 L59 52Z', fill: 'url(#ging-gold)' },
        { d: 'M60 48 L78 84 L62 77 L56 88 L51 52Z', fill: 'url(#ging-gold)' },
        { d: 'M45 36 Q55 30 65 36 L66 54 Q55 60 44 54Z', fill: '#d4a94f' }]) },
    { w: 66, svg: () => sticker([70, 160], [
        { d: HEART, fill: 'url(#pinkGrad)', tf: 'translate(3 0) scale(.54)' },
        { d: 'M25 54 h20 v12 h-20z', fill: '#ff5fae' },
        { d: 'M28 66 h14 a4 4 0 0 1 4 4 v76 a7 7 0 0 1 -7 7 h-8 a7 7 0 0 1 -7 -7 v-76 a4 4 0 0 1 4 -4z', fill: '#1c1b20' }],
        `<rect x="28" y="96" width="14" height="6" fill="#ff5fae"/>
         <path d="${oval(22, 20, 9, 4.5)}" fill="#fff" opacity=".5" transform="rotate(-35 22 20)"/>
         <path d="${STAR}" transform="translate(48 -8) scale(.3)" fill="#fff" stroke="#ffb3d6" stroke-width="3"/>
         <path d="${STAR}" transform="translate(-6 30) scale(.22)" fill="#fff" stroke="#ffb3d6" stroke-width="3"/>`, 5) },
    { w: 52, svg: () => sticker([60, 60], [{ d: STAR, fill: '#ffc83d' }], '', 5) },
    { w: 40, svg: () => sticker([60, 60], [{ d: STAR, fill: '#ff8fb1' }], '', 5) },
    { w: 78, svg: () => sticker([80, 100], [
        { d: 'M40 4 L8 92 Q40 102 72 92Z', fill: 'url(#stripe-pink)' },
        { d: 'M6 88 Q40 104 74 88 L76 98 Q40 114 4 98Z', fill: '#ffc83d' },
        { d: oval(40, 6, 9, 9), fill: '#ffc83d' }]) },
    { w: 92, svg: () => {
        let p = ''; for (let i = 0; i < 5; i++) p += `{"d":"${oval(50, 28, 14, 22)}","tf":"rotate(${i * 72} 50 50)"},`;
        const shapes = JSON.parse(`[${p}{"d":"${oval(50, 50, 11, 11)}"}]`).map((s, i) => ({ ...s, fill: i < 5 ? '#f08aa6' : '#ffc83d' }));
        return sticker([100, 100], shapes); } },
    // hand-drawn ink doodles (no paper rim)
    { w: 120, doodle: true, svg: () => doodle([120, 80], `<path d="M6 62 C28 8 74 4 102 38"/><path d="M86 24 L103 40 L82 50"/>`) },
    { w: 110, doodle: true, svg: () => doodle([110, 30], `<path d="M4 18 q9 -16 18 0 t18 0 t18 0 t18 0 t18 0"/>`) },
    { w: 96, doodle: true, svg: () => `<svg viewBox="0 0 96 44" aria-hidden="true"><text x="48" y="34" text-anchor="middle" font-family="Caveat,cursive" font-weight="700" font-size="40" fill="${INK}" filter="url(#rough2)">xoxo</text></svg>` },
    { w: 90, doodle: true, svg: () => `<svg viewBox="0 0 120 105" aria-hidden="true"><path d="${HEART}" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" transform="${inset(.9)}" filter="url(#rough2)"/></svg>` },
    { w: 70, doodle: true, svg: () => `<svg viewBox="0 0 70 30" aria-hidden="true"><text x="35" y="24" text-anchor="middle" font-size="24" fill="#e8667f" letter-spacing="4">♥♥♥</text></svg>` },
    // Paper-cut Birthday Cake sticker
    { w: 92, svg: () => sticker([100, 110], [
        { d: 'M14 58 h72 v34 a6 6 0 0 1 -6 6 h-60 a6 6 0 0 1 -6 -6z', fill: '#f6a8be' },
        { d: 'M18 36 h64 v22 h-64z', fill: '#fff4f6' },
        { d: 'M46 14 h8 v22 h-8z', fill: '#ffc83d' },
        { d: 'M50 4 C54 9 54 13 50 15 C46 13 46 9 50 4Z', fill: '#ff7a3d' }],
        `<path d="M14 66 q9 8 18 0 t18 0 t18 0 t18 0" fill="none" stroke="#fffdf8" stroke-width="4" stroke-linecap="round"/>
         <circle cx="30" cy="82" r="3" fill="#fff"/><circle cx="50" cy="82" r="3" fill="#ffc83d"/><circle cx="70" cy="82" r="3" fill="#fff"/>`, 5) },
    // Paper-cut Pink Balloon sticker
    { w: 68, svg: () => sticker([70, 130], [
        { d: 'M35 8 C12 8 6 28 6 44 C6 66 24 80 35 84 C46 80 64 66 64 44 C64 28 58 8 35 8Z', fill: 'url(#pinkGrad)' },
        { d: 'M31 84 h8 l-2 6 h-4z', fill: '#e0307f' }],
        `<path d="M35 90 Q28 106 38 124" fill="none" stroke="#b3243f" stroke-width="2.2" stroke-linecap="round"/>
         <path d="${oval(23, 30, 6, 12)}" fill="#fff" opacity=".4" transform="rotate(20 23 30)"/>`, 5) },
    // Paper-cut Gold Balloon sticker
    { w: 64, svg: () => sticker([70, 130], [
        { d: 'M35 8 C12 8 6 28 6 44 C6 66 24 80 35 84 C46 80 64 66 64 44 C64 28 58 8 35 8Z', fill: '#ffc83d' },
        { d: 'M31 84 h8 l-2 6 h-4z', fill: '#d4941c' }],
        `<path d="M35 90 Q42 106 32 124" fill="none" stroke="#9e6d14" stroke-width="2.2" stroke-linecap="round"/>
         <path d="${oval(23, 30, 6, 12)}" fill="#fff" opacity=".45" transform="rotate(20 23 30)"/>`, 5) },
    // washi tape
    { w: 96, tape: true, html: () => `<i class="tape-in" style="--a:${sPick(['#f0a0b8', '#9fd6cf', '#f4cf6a'])}"></i>` }
  ];

  /* ---------- Torn paper strips with words ---------- */
  const STRIP_STYLES = [
    { c: 's-cream', fs: 1.9 }, { c: 's-blue', fs: 1.45 }, { c: 's-pink', fs: 1.7 },
    { c: 's-kraft', fs: 1.45 }, { c: 's-news', fs: 2 }, { c: 's-cream2', fs: 1.55 }
  ];
  const strip = (text, i) => {
    const s = STRIP_STYLES[i % STRIP_STYLES.length];
    return { w: 0, strip: true, html: () => `<span class="strip ${s.c}" style="--fs:${s.fs}rem">${text}</span>` };
  };

  /* ---------- Placing everything ---------- */
  const scrap = $('#scrap');
  let userPics = [];               // images the person listed (loaded)

  function makeEl(item, sc) {
    const el = document.createElement('div');
    el.className = 'stk' + (item.doodle ? ' doodle' : '') + (item.tape ? ' tape-wrap' : '');
    if (item.strip) { el.innerHTML = item.html(); el.style.setProperty('--sc', sc); return el; }
    el.style.width = item.w * sc + 'px';
    el.innerHTML = item.svg ? item.svg() : item.html();
    return el;
  }

  function picEl(it, sc) {
    const el = document.createElement('div');
    const cut = it.style === 'cutout';
    el.className = 'stk pic ' + (cut ? 'pic-cutout' : 'pic-torn');
    let w = (it.size || 150) * sc;
    const ratio = it.im.naturalHeight / it.im.naturalWidth;
    if (ratio * w > 210 * sc) w = 210 * sc / ratio;           // keep tall pictures from getting huge
    el.style.width = w + 'px';
    const img = new Image(); img.src = it.im.src; img.alt = ''; img.draggable = false;
    el.append(img);
    return el;
  }

  // Place every sticker where its real (rotated) footprint does not touch another one.
  function layout() {
    resetSeed(20261225);                                        // fixed seed: same exact positions on every reload
    const main = $('main'), W = main.clientWidth, Hs = $('#finale').offsetTop;
    const mob = W < 640, sc = mob ? .48 : W < 1000 ? .78 : 1;
    const pad = mob ? 8 : 14;                                   // breathing room between neighbours
    scrap.style.height = Hs + 'px';
    scrap.replaceChildren();

    // Build deterministic queue: user photos first, then phrases & decorations mixed
    const want = Math.max(8, Math.round(Hs / (mob ? 185 : 200)));
    const decor = DECOR.map((d, i) => i);
    const texts = (CONFIG.scrapTexts && CONFIG.scrapTexts.length) ? CONFIG.scrapTexts : ["Happy birthday MoonBird", "Queen", "Bestie", "Love you 3000"];
    const queue = userPics.map(p => ({ pic: p }));
    let di = 0, ti = 0;
    while (queue.length < want) {
      if (queue.length % 3 === 1) queue.push({ item: strip(texts[ti % texts.length], ti++) });
      else queue.push({ item: DECOR[decor[di++ % decor.length]] });
    }
    const list = queue.slice(0, Math.max(want, userPics.length));

    const placed = [];                                          // rectangles already taken
    const hit = (a, b) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;
    const marginMin = mob ? 6 : 12;
    const marginMax = mob ? 14 : (W > 1100 ? Math.round(W * 0.14) : Math.round(W * 0.08));

        // Find the available space between the cake and letter sections.
    const cakeSection = $('#cakeSec');
    const cakeEndEl = $('#blow') || $('#cake');
    const letterSection = $('#letterSec');
    const letterHeading = letterSection
      ? letterSection.querySelector('h2')
      : null;

    const cakeBottom = cakeSection && cakeEndEl
      ? cakeSection.offsetTop + cakeEndEl.offsetTop + cakeEndEl.offsetHeight
      : 0;

    const letterTop = letterSection && letterHeading
      ? letterSection.offsetTop + letterHeading.offsetTop
      : Hs;

    list.forEach((q, k) => {
      const el = q.pic ? picEl(q.pic, sc) : makeEl(q.item, sc);
      const rot = sRange(-10, 10);
      el.style.setProperty('--r', rot.toFixed(1) + 'deg');
      scrap.append(el);
      const w = el.offsetWidth || 72, h = el.offsetHeight || 72;
      const th = Math.abs(rot) * Math.PI / 180;
      const bw = w * Math.cos(th) + h * Math.sin(th), bh = w * Math.sin(th) + h * Math.cos(th);
      const band = Hs / list.length;

      // Identify only img6 and img7.
      const photoName = q.pic && q.pic.src
        ? q.pic.src.split('/').pop().toLowerCase()
        : '';

      const moveToCakeLetterGap =
        photoName === 'img6.png' || photoName === 'img7.jpeg';

      let aim = (k + .5) * band;

      // Move these two photos between the cake and letter.
      if (moveToCakeLetterGap && letterTop > cakeBottom) {
        const gapTop = cakeBottom + h / 2 + 8;
        const gapBottom = letterTop - h / 2 - 8;

        const placement = photoName === 'img6.png' ? 0.34 : 0.68;

        aim = gapBottom > gapTop
          ? gapTop + (gapBottom - gapTop) * placement
          : cakeBottom + (letterTop - cakeBottom) * placement;
      }
      const side = (k % 2 === 0) ? 'L' : 'R';

      for (let att = 0; att < 90; att++) {
        const curSide = att < 45 ? side : (sRand() < .5 ? 'L' : 'R');
        const edge = sRange(marginMin, marginMax);
        let x = curSide === 'L' ? edge : W - w - edge;
        // Clamp strictly inside viewport so nothing gets cut off on Android
        x = Math.max(4, Math.min(W - w - 4, x));
        const y = moveToCakeLetterGap
          ? aim - h / 2 + sRange(-5, 5)
          : (att < 45
              ? aim - h / 2 + sRange(-.45, .45) * band
              : sRange(8, Math.max(12, Hs - h - 8)));
        const cx = x + w / 2, cy = y + h / 2;
        const r = { l: cx - bw / 2 - pad, r: cx + bw / 2 + pad, t: cy - bh / 2 - pad, b: cy + bh / 2 + pad };
        if (r.t < 0 || r.b > Hs) continue;
        if (placed.some(p => hit(p, r))) continue;
        placed.push(r);
        el.style.left = Math.round(x) + 'px';
        el.style.top = Math.round(y) + 'px';
        el.style.setProperty('--d', (Math.min(k, 8) * 0.05).toFixed(2) + 's');
        return;
      }
      el.remove();
    });
    scrap.querySelectorAll('.stk').forEach(el => popIO.observe(el));
  }
  const popIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); popIO.unobserve(e.target); } }), { threshold: .1 });

  /* ---------- Load the user's pictures, then build ---------- */
  const wanted = [...(CONFIG.cutouts || []), ...(CONFIG.photosAsCutouts ? (CONFIG.photos || []).map(p => ({ src: p.src, style: 'torn', size: 135 })) : [])]
    .filter(x => x && x.src);
  Promise.all(wanted.map(it => new Promise(done => {
    const im = new Image();
    im.onload = () => done({ ...it, im });
    im.onerror = () => done(null);
    im.src = it.src;
  }))).then(list => {
    userPics = list.filter(Boolean);
    const go = () => layout();
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(go);
  });

  let lastW = innerWidth, t;
  addEventListener('resize', () => {
    if (Math.abs(innerWidth - lastW) < 40) return;      // ignore phone address-bar wiggles
    lastW = innerWidth;
    clearTimeout(t); t = setTimeout(layout, 250);
  });

  /* ================= Film reel ================= */
  (function reel() {
    const photos = (CONFIG.photos || []).filter(p => p && (p.src || p.caption));
    if (!photos.length) { $('#reelSec').hidden = true; return; }
    const FW = 236, emoji = ['🌸', '🎂', '💐', '🎀', '💖'];
    const mk = (p, n) => {
      const f = document.createElement('figure');
      f.className = 'frame';
      const shot = document.createElement('div');
      shot.className = 'shot';
      shot.textContent = emoji[n % emoji.length];
      if (p.src) {
        const img = new Image();
        img.alt = p.caption || '';
        img.onload = () => shot.replaceChildren(img);
        img.src = p.src;
      }
      const cap = document.createElement('figcaption');
      cap.innerHTML = `<span class="no">▶ ${(n % 36) + 1}A</span><span class="cap"></span>`;
      cap.lastChild.textContent = p.caption || '';
      f.append(shot, cap);
      return f;
    };
    const set = [];
    while (set.length < 4 || set.length * FW < innerWidth * 1.25) photos.forEach(p => set.push(p));
    const track = $('#reelTrack');
    for (let copy = 0; copy < 2; copy++) set.forEach((p, i) => track.append(mk(p, i)));
    track.style.setProperty('--dur', Math.round(set.length * FW / 45) + 's');
  })();
})();
