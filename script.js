const $ = s => document.querySelector(s);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const COLORS = ['#df5a7c', '#d95b43', '#ffc83d', '#9b6dea', '#ff8a3d', '#4aa8e8'];

/* ---------- Text from config ---------- */
$('#herName').textContent = CONFIG.herName;
$('#dateLine').textContent = CONFIG.birthdayDate;
$('#letterTitle').textContent = CONFIG.letterTitle;
$('#letterSign').textContent = CONFIG.yourName;

/* ---------- Flowers ---------- */
function flower(parent, x, height, color, delay = 0) {
  const petals = pick([5, 6, 8]);
  let head = '';
  for (let i = 0; i < petals; i++)
    head += `<ellipse cx="30" cy="16" rx="9" ry="15" fill="${color}" transform="rotate(${i * 360 / petals} 30 30)"/>`;
  const el = document.createElement('div');
  el.className = 'flower';
  el.style.cssText = `left:${x};animation-delay:${delay}s,${delay + 1.4}s`;
  el.innerHTML = `<svg width="60" height="${height}" viewBox="0 0 60 ${height}">
    <path d="M30 30 Q${rand(18, 42)} ${height / 2} 30 ${height}" stroke="#5fae7a" stroke-width="4" fill="none"/>
    <ellipse cx="42" cy="${height * .68}" rx="13" ry="5" fill="#5fae7a" transform="rotate(-30 42 ${height * .68})"/>
    ${head}<circle cx="30" cy="30" r="8" fill="${color === '#ffc83d' ? '#8e4b1f' : '#ffd84d'}"/></svg>`;
  parent.append(el);
}
document.querySelectorAll('.bouquet').forEach(b => {
  for (let i = 0; i < 9; i++) flower(b, `${rand(0, 80)}%`, rand(90, 240), pick(COLORS), rand(0, 1.5));
});
$('#finaleTitle').textContent = `Happy Birthday, ${CONFIG.herName}`;
const meadowCount = Math.max(9, Math.floor(innerWidth / 70));
for (let i = 0; i < meadowCount; i++)
  flower($('#meadow'), `${i * 100 / meadowCount}%`, rand(80, 160), pick(COLORS), rand(0, 1.5));

/* ---------- Calendar: January, birthday marked with a heart ---------- */
const year = CONFIG.calendarYear;
$('#calTitle').textContent = `January ${year}`;
const offset = new Date(year, 0, 1).getDay();
const cells = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => `<b>${d}</b>`)
  .concat(Array(offset).fill('<span></span>'));
for (let d = 1; d <= 31; d++)
  cells.push(d === 1 ? '<span class="bday" title="Her birthday">1</span>' : `<span>${d}</span>`);
$('#calGrid').innerHTML = cells.join('');

/* ---------- Confetti, hearts and petals (canvas) ---------- */
const canvas = $('#fx'), ctx = canvas.getContext('2d');
let bits = [];
function resize() { canvas.width = innerWidth; canvas.height = innerHeight; }
addEventListener('resize', resize); resize();

function burst(x, y, n = 80) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, Math.PI * 2), v = rand(2, 9);
    bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 3, g: .15, life: rand(60, 120),
      size: rand(5, 11), color: pick(COLORS), rot: rand(0, 6), shape: pick(['rect', 'heart', 'petal']) });
  }
}
function petal() {
  bits.push({ x: rand(0, canvas.width), y: -20, vx: rand(-.6, .6), vy: rand(.8, 2), g: 0, life: 900,
    size: rand(7, 13), color: pick(['#df5a7c', '#f2b8ae', '#ff9dbb']), rot: rand(0, 6), shape: 'petal' });
}
function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  bits = bits.filter(p => p.life-- > 0 && p.y < canvas.height + 30);
  for (const p of bits) {
    p.vy += p.g; p.x += p.vx + (p.g ? 0 : Math.sin(p.y / 40)); p.y += p.vy; p.rot += .03;
    if (p.g) p.vx *= .98;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.color;
    ctx.globalAlpha = Math.min(1, p.life / 30);
    if (p.shape === 'heart') { ctx.font = `${p.size * 2}px serif`; ctx.fillText('♥', 0, 0); }
    else if (p.shape === 'petal') { ctx.beginPath(); ctx.ellipse(0, 0, p.size, p.size / 2, 0, 0, 7); ctx.fill(); }
    else ctx.fillRect(0, 0, p.size, p.size / 2);
    ctx.restore();
  }
  requestAnimationFrame(draw);
}
draw();

/* ---------- Music ---------- */
let audioCtx, song, timer, playing = false;
// [note frequency, beats] : "Happy Birthday to You"
const G = 392, A = 440, B = 493.9, C = 523.3, D = 587.3, E = 659.3, F = 698.5, G2 = 784;
const TUNE = [[G,.75],[G,.25],[A,1],[G,1],[C,1],[B,2], [G,.75],[G,.25],[A,1],[G,1],[D,1],[C,2],
  [G,.75],[G,.25],[G2,1],[E,1],[C,1],[B,1],[A,2], [F,.75],[F,.25],[E,1],[C,1],[D,1],[C,2]];

function note(freq, at, length) {
  [[1, .18], [2, .05], [3, .02]].forEach(([mult, vol]) => {   // music-box tone
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.frequency.value = freq * mult;
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(.001, at + length + .4);
    o.connect(g).connect(audioCtx.destination);
    o.start(at); o.stop(at + length + .5);
  });
}
function playTune() {
  const beat = .55;
  let t = audioCtx.currentTime + .1;
  for (const [f, d] of TUNE) { note(f, t, d * beat); t += d * beat; }
  timer = setTimeout(playTune, (t - audioCtx.currentTime + 1.5) * 1000);
}
function setMusic(on) {
  playing = on;
  $('#musicBtn').classList.toggle('playing', on);
  if (CONFIG.musicFile) {
    if (!song) { song = new Audio(CONFIG.musicFile); song.loop = true; }
    on ? song.play().catch(() => setMusic(false)) : song.pause();
    return;
  }
  clearTimeout(timer);
  if (audioCtx) audioCtx.close();
  audioCtx = null;
  if (on) { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); playTune(); }
}
$('#musicBtn').onclick = () => setMusic(!playing);

/* ---------- Gift gate + typing ---------- */
$('#gift').onclick = () => {
  if ($('#gate').classList.contains('opening')) return;
  $('#gate').classList.add('opening');
  setMusic(true);
  burst(innerWidth / 2, innerHeight / 2, 160);
  setTimeout(() => {
    $('#gate').classList.add('gone');
    document.body.classList.remove('locked');
    $('#musicBtn').hidden = false;
    typeLines();
    setInterval(petal, 450);
  }, 900);
};
function typeLines(line = 0, i = 0, erasing = false) {
  const text = CONFIG.typedLines[line];
  $('#typed').textContent = text.slice(0, i);
  if (!erasing && i < text.length) setTimeout(typeLines, 55, line, i + 1);
  else if (!erasing) setTimeout(typeLines, 1800, line, i, true);
  else if (i > 0) setTimeout(typeLines, 25, line, i - 1, true);
  else setTimeout(typeLines, 300, (line + 1) % CONFIG.typedLines.length);
}

/* ---------- Scroll reveal ---------- */
const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('show')), { threshold: .15 });
document.querySelectorAll('.reveal').forEach(s => io.observe(s));

/* ---------- Cake ---------- */
for (let i = 0; i < CONFIG.candleCount; i++) {
  const c = document.createElement('button');
  c.className = 'candle';
  c.setAttribute('aria-label', 'Blow out candle');
  c.onclick = () => {
    if (c.classList.contains('out')) return;
    c.classList.add('out');
    if (!document.querySelector('.candle:not(.out)')) {
      $('#cakeHint').textContent = `Yay! May every wish come true, ${CONFIG.herName} 🎉`;
      $('#relight').hidden = false;
      [.2, .5, .8].forEach((x, k) => setTimeout(() => burst(innerWidth * x, innerHeight * .4, 120), k * 350));
    }
  };
  $('#candles').append(c);
}
$('#relight').onclick = () => {
  document.querySelectorAll('.candle').forEach(c => c.classList.remove('out'));
  $('#relight').hidden = true;
  $('#cakeHint').textContent = 'Make another wish!';
};

/* ---------- Balloons ---------- */
let left = CONFIG.reasons.length;
CONFIG.reasons.forEach((text, i) => {
  const b = document.createElement('button');
  b.className = 'balloon';
  b.setAttribute('aria-label', 'Pop balloon');
  b.style.cssText = `--c:${COLORS[i % COLORS.length]};animation-delay:${-rand(0, 3)}s`;
  b.onclick = () => {
    if (b.classList.contains('popped')) return;
    const r = b.getBoundingClientRect();
    burst(r.x + r.width / 2, r.y + r.height / 2, 40);
    b.classList.add('popped');
    $('#reason').textContent = text;
    if (--left === 0) setTimeout(() => $('#reason').textContent = 'And a million more reasons… 💖', 2500);
  };
  $('#balloons').append(b);
});

/* ---------- Photos ---------- */
CONFIG.photos.forEach((p, i) => {
  const card = document.createElement('figure');
  card.className = 'polaroid';
  card.style.setProperty('--r', `${[-6, 3, -2][i % 3]}deg`);
  const pic = document.createElement('div'), cap = document.createElement('p');
  pic.className = 'pic';
  pic.textContent = ['🌸', '🎂', '💐'][i % 3];
  cap.textContent = p.caption;
  if (p.src) {
    const img = new Image();
    img.alt = p.caption;
    img.onload = () => pic.replaceChildren(img);
    img.src = p.src;
  }
  card.append(pic, cap);
  $('#photos').append(card);
});

/* ---------- Envelope + letter ---------- */
let typing, opening;
$('#envelope').onclick = () => {
  if (opening) return;
  opening = true;
  $('#envelope').classList.add('open');
  setTimeout(() => {
    $('#modal').hidden = false;
    burst(innerWidth / 2, innerHeight / 3, 150);
    let i = 0;
    const body = $('#letterBody');
    body.textContent = '';
    typing = setInterval(() => {
      body.textContent = CONFIG.letter.slice(0, ++i);
      if (i >= CONFIG.letter.length) clearInterval(typing);
    }, 35);
    $('#close').focus();
  }, 1700);
};
function closeLetter() {
  if ($('#modal').hidden) return;
  clearInterval(typing);
  $('#modal').hidden = true;
  $('#envelope').classList.remove('open');
  opening = false;
}
$('#close').onclick = closeLetter;
addEventListener('keydown', e => e.key === 'Escape' && closeLetter());
