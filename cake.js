/* ===== Cake: real-looking candles, living flames, ONE tap blows them all out ===== */
(() => {
  const cake = $('#cake'), cv = $('#flames'), g = cv.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches ? .3 : 1;   // gentler flicker if the device asks
  const BLOW_MS = 420;                    // how long one flame takes to bend over and die

  /* ---------- Candles (wax body is CSS, flame is drawn on the canvas) ---------- */
  const WAX = [['#ff8fb1', '#fff3f6'], ['#7fc8ff', '#f4fbff'], ['#ffd36b', '#fff9e6'], ['#b99cff', '#f6f1ff'], ['#74dcb8', '#f1fffa']];
  const flames = [];
  for (let i = 0; i < CONFIG.candleCount; i++) {
    const [c1, c2] = WAX[i % WAX.length];
    const el = document.createElement('div');
    el.className = 'candle';
    el.style.cssText = `--h:${Math.round(rand(58, 68))}px;--tilt:${rand(-2.2, 2.2).toFixed(1)}deg;--c1:${c1};--c2:${c2}`;
    el.innerHTML = '<i class="wick"></i>';
    $('#candles').append(el);
    flames.push({ wick: el.firstChild, seed: rand(0, 100), x: 0, y: 0, litAt: Infinity, blowAt: Infinity });
  }

  /* ---------- State ---------- */
  let W = 0, H = 0, visible = false, blown = false, frameNo = 0, smoke = [], lightTimer;
  const ease = k => 1 - Math.pow(1 - k, 3);

  function fit(r) {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // how big is this flame right now (0 = not lit / blown out, 1 = full) and how hard the wind hits it
  function look(f, now) {
    if (now < f.litAt) return { s: 0, wind: 0 };
    const grow = ease(Math.min(1, (now - f.litAt) / 500));
    if (now < f.blowAt) return { s: grow, wind: 0 };
    const k = (now - f.blowAt) / BLOW_MS;
    if (k >= 1) return { s: 0, wind: 0, out: true };
    return { s: grow * (1 - Math.pow(k, 1.7)), wind: Math.min(1, (now - f.blowAt) / 110) };
  }

  /* ---------- Drawing ---------- */
  function drop(x, y, w, h, lean, bend) {            // teardrop: round bottom at (x,y), tip at (x+lean, y-h)
    g.beginPath();
    g.moveTo(x, y + h * .05);
    g.bezierCurveTo(x - w, y + h * .02, x - w * .9 + bend, y - h * .45, x + lean, y - h);
    g.bezierCurveTo(x + w * .9 + bend, y - h * .45, x + w, y + h * .02, x, y + h * .05);
    g.closePath();
  }
  function layer(x, y, w, h, lean, bend, stops) {
    const gr = g.createLinearGradient(0, y, 0, y - h);
    stops.forEach(([o, c]) => gr.addColorStop(o, c));
    g.fillStyle = gr;
    drop(x, y, w, h, lean, bend);
    g.fill();
  }

  function drawGlow(f, t, s, wind) {
    if (s <= 0) return;
    const flick = .9 + .1 * Math.sin(t * 11 + f.seed) * calm;
    const cx = f.x + wind * 6, cy = f.y - 20 * s, R = 78 * s * flick;
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, R);
    gr.addColorStop(0, `rgba(255,190,90,${.42 * s})`);
    gr.addColorStop(.45, `rgba(255,150,60,${.14 * s})`);
    gr.addColorStop(1, 'rgba(255,140,50,0)');
    g.fillStyle = gr;
    g.fillRect(cx - R, cy - R, R * 2, R * 2);
  }

  function drawFlame(f, t, s, wind) {
    if (s <= 0) return;
    const n = (a, b) => Math.sin(t * a + f.seed) * .6 + Math.sin(t * b + f.seed * 1.7) * .4;   // lively but smooth "noise"
    const flick = 1 + (.07 * Math.sin(t * 19 + f.seed) + .05 * Math.sin(t * 31 + f.seed * 2.3)) * calm;
    const turb = 1 + wind * 2.5;
    const sway = n(2.4 * turb, 4.3 * turb) * calm;
    const x = f.x, y = f.y + 2;
    const h = 40 * s * flick * (1 - wind * .35), w = 7.6 * s * (1 + wind * .15);
    const lean = sway * 3.2 + wind * 20 * s, bend = sway * 1.6 + wind * 6;

    // soft outer halo, orange body, yellow body, white-hot core — drawn big to small
    layer(x, y, w * 1.35, h * 1.12, lean * 1.1, bend, [[0, 'rgba(255,140,40,.0)'], [.3, 'rgba(255,150,50,.28)'], [1, 'rgba(255,110,30,0)']]);
    layer(x, y, w, h, lean, bend, [[0, 'rgba(255,140,30,.4)'], [.25, 'rgba(255,150,35,.88)'], [.7, 'rgba(255,120,25,.78)'], [1, 'rgba(255,90,20,0)']]);
    layer(x, y, w * .72, h * .8, lean * .8, bend * .8, [[0, 'rgba(255,215,100,.65)'], [.3, 'rgba(255,228,115,.98)'], [.8, 'rgba(255,195,65,.82)'], [1, 'rgba(255,170,40,0)']]);
    layer(x, y, w * .38, h * .5, lean * .5, bend * .5, [[0, 'rgba(255,255,255,.25)'], [.35, 'rgba(255,255,244,.98)'], [.85, 'rgba(255,246,196,.55)'], [1, 'rgba(255,240,170,0)']]);

    // the little blue bit at the bottom of a real flame
    g.save();
    g.translate(x, y - h * .1); g.scale(1, 1.55);
    const b = g.createRadialGradient(0, 0, 0, 0, 0, w * .75);
    b.addColorStop(0, 'rgba(90,140,255,.85)'); b.addColorStop(1, 'rgba(90,140,255,0)');
    g.fillStyle = b;
    g.beginPath(); g.arc(0, 0, w * .75, 0, 7); g.fill();
    g.restore();
  }

  function drawEmber(f, now) {                       // wick keeps glowing for a moment after the flame dies
    const e = 1 - (now - (f.blowAt + BLOW_MS)) / 2400;
    if (e <= 0) return;
    const flick = .75 + .25 * Math.sin(now / 90 + f.seed);
    const gr = g.createRadialGradient(f.x, f.y + 1, 0, f.x, f.y + 1, 5);
    gr.addColorStop(0, `rgba(255,150,60,${e * flick})`);
    gr.addColorStop(1, 'rgba(255,100,30,0)');
    g.fillStyle = gr;
    g.fillRect(f.x - 6, f.y - 5, 12, 12);
  }

  function drawSmoke() {
    smoke = smoke.filter(p => p.life < p.max);
    for (const p of smoke) {
      p.life++;
      p.x += p.vx + Math.sin(p.life * .06 + p.ph) * .45;
      p.y += p.vy; p.vy *= .992; p.vx *= .985; p.r += p.gr;
      const a = p.a * Math.pow(Math.max(0, 1 - p.life / p.max), 1.4) * Math.min(1, p.life / 8);
      const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
      gr.addColorStop(0, `rgba(150,140,146,${a})`);
      gr.addColorStop(1, 'rgba(150,140,146,0)');
      g.fillStyle = gr;
      g.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
    }
  }

  function loop(now) {
    requestAnimationFrame(loop);
    if (!visible) return;
    frameNo++;
    const cr = cv.getBoundingClientRect();
    if (Math.abs(cr.width - W) > 1 || Math.abs(cr.height - H) > 1) fit(cr);
    g.clearRect(0, 0, W, H);
    const t = now / 1000;

    const st = flames.map(f => {
      const wr = f.wick.getBoundingClientRect();
      f.x = wr.left + wr.width / 2 - cr.left;
      f.y = wr.top - cr.top + 1;
      return look(f, now);
    });
    flames.forEach((f, i) => drawGlow(f, t, st[i].s, st[i].wind));
    flames.forEach((f, i) => {
      drawFlame(f, t, st[i].s, st[i].wind);
      if (st[i].out) {
        drawEmber(f, now);
        if (now < f.blowAt + BLOW_MS + 1500 && frameNo % 2 === 0)       // a thin trail of smoke for ~1.5s
          smoke.push({ x: f.x + rand(-1, 1), y: f.y - 6, vx: rand(.2, .8), vy: -rand(.55, 1.05), r: rand(2, 3.5), gr: rand(.07, .13),
            life: 0, max: rand(80, 135), a: rand(.35, .5), ph: rand(0, 6.28) });
      }
    });
    drawSmoke();
  }
  requestAnimationFrame(loop);

  /* ---------- Light / blow / relight ---------- */
  function lightAll() {
    const now = performance.now();
    blown = false; smoke = [];
    flames.forEach((f, i) => { f.litAt = now + 300 + i * 330; f.blowAt = Infinity; });   // lit one after another, like a match going round
  }

  function whoosh() {                                  // soft breath sound made from noise
    try {
      const a = sharedAC();
      const len = Math.floor(a.sampleRate * .8), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.6);
      const src = a.createBufferSource(); src.buffer = buf;
      const f = a.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = .6;
      f.frequency.setValueAtTime(450, a.currentTime); f.frequency.exponentialRampToValueAtTime(1700, a.currentTime + .6);
      const gain = a.createGain(); gain.gain.value = .55;
      src.connect(f).connect(gain).connect(a.destination); src.start();
    } catch (e) { /* no sound is fine */ }
  }

  function blow() {
    if (blown || !visible) return;
    blown = true;
    const now = performance.now();
    flames.forEach((f, i) => { f.blowAt = now + i * 95 + rand(0, 70); });      // one breath, flames go out left → right
    whoosh();
    $('#blow').hidden = true;
    const allOut = flames.length * 95 + 70 + BLOW_MS + 500;
    setTimeout(() => {
      $('#cakeHint').textContent = `Yay! May every wish come true, and give you everything you quietly wished for. 🎉`;
      $('#relight').hidden = false;
      [.2, .5, .8].forEach((x, k) => setTimeout(() => burst(innerWidth * x, innerHeight * .4, 120), k * 350));
    }, allOut);
  }

  cake.addEventListener('click', blow);
  cake.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); blow(); } });
  $('#blow').onclick = blow;
  $('#relight').onclick = () => {
    $('#relight').hidden = true;
    $('#blow').hidden = false;
    $('#cakeHint').textContent = 'Make another wish!';
    lightAll();
  };

  // light the candles the first time the cake scrolls into view
  let lit = false;
  new IntersectionObserver(es => es.forEach(e => visible = e.isIntersecting), { rootMargin: '200px 0px' }).observe(cake);
  new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting && !lit) { lit = true; lightAll(); }
  }), { threshold: .5 }).observe(cake);
})();
