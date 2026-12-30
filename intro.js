
(() => {
  'use strict';

  const MESSAGE_TEXT = CONFIG.introText || `Happy Birthday Ruhi`;
  const HOLD_AFTER_NAME = (CONFIG.introHold != null ? CONFIG.introHold : 4);   // seconds the finished portrait stays before the page opens
  const WEAVE_DURATION = 15.0;
  const isPhone = () => window.innerWidth < 700;

  const root = document.getElementById('intro');
  const canvas = document.getElementById('introStage');
  const ctx = canvas.getContext('2d');
  let running = false, finished = false, prepared = false, rafId = 0, onFinish = null;

  let W = window.innerWidth;
  let H = window.innerHeight;
  let DPR = Math.min(window.devicePixelRatio || 1, 2);
  let lastResizeW = W;

  function resizeCanvas() {
    W = window.innerWidth;
    H = window.innerHeight;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  resizeCanvas();

  const clamp = (v, lo, hi) => v < lo ? lo : (v > hi ? hi : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
  function rand(seed) {
    const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  function hilbertIndex(x, y, order) {
    let d = 0;
    let n = 1 << order;
    for (let s = n >> 1; s > 0; s >>= 1) {
      const rx = (x & s) > 0 ? 1 : 0;
      const ry = (y & s) > 0 ? 1 : 0;
      d += s * s * ((3 * rx) ^ ry);
      if (ry === 0) {
        if (rx === 1) {
          x = (n - 1) - x;
          y = (n - 1) - y;
        }
        const t = x; x = y; y = t;
      }
    }
    return d;
  }

  // --- Web Audio Lullaby Engine ---
  class LullabyAudio {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.started = false;
      this.beatDur = 60 / 68;
      this.barIdx = 0;
      this.stepIdx = 0;
      this.nextNoteTime = 0;
      this.timer = null;
      this.chords = [
        { bass: 73.42, pad: [293.66, 369.99, 440.00], arp: [587.33, 739.99, 880.00, 1174.66] },
        { bass: 61.74, pad: [246.94, 293.66, 369.99, 440.00], arp: [493.88, 587.33, 739.99, 880.00] },
        { bass: 98.00, pad: [196.00, 246.94, 293.66, 369.99], arp: [392.00, 493.88, 587.33, 739.99] },
        { bass: 110.00, pad: [220.00, 277.18, 329.63, 392.00], arp: [440.00, 554.37, 659.25, 783.99] },
        { bass: 92.50, pad: [185.00, 220.00, 277.18, 329.63], arp: [369.99, 440.00, 554.37, 659.25] },
        { bass: 61.74, pad: [246.94, 293.66, 369.99, 440.00], arp: [493.88, 587.33, 739.99, 987.77] },
        { bass: 82.41, pad: [164.81, 196.00, 246.94, 293.66], arp: [329.63, 392.00, 493.88, 587.33] },
        { bass: 110.00, pad: [220.00, 277.18, 329.63, 392.00, 493.88], arp: [440.00, 554.37, 659.25, 987.77] }
      ];
      this.melody = [
        [739.99, 0, 880.00, 0],
        [739.99, 659.25, 587.33, 0],
        [493.88, 0, 587.33, 659.25],
        [554.37, 0, 440.00, 0],
        [659.25, 0, 739.99, 880.00],
        [987.77, 880.00, 739.99, 0],
        [659.25, 587.33, 493.88, 0],
        [554.37, 659.25, 587.33, 0]
      ];
      this.lastPluck = 0;
    }

    init() {
      if (this.ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = window.sharedAC ? window.sharedAC() : new AC();
      if (!this.ctx) return;
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.42;

      const len = this.ctx.sampleRate * 3.8;
      const ir = this.ctx.createBuffer(2, len, this.ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch);
        for (let i = 0; i < len; i++) {
          d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.4) * 0.55;
        }
      }
      const reverb = this.ctx.createConvolver();
      reverb.buffer = ir;
      const wet = this.ctx.createGain(); wet.gain.value = 0.52;
      const dry = this.ctx.createGain(); dry.gain.value = 0.72;

      this.master.connect(dry);
      this.master.connect(reverb);
      reverb.connect(wet);
      dry.connect(this.ctx.destination);
      wet.connect(this.ctx.destination);
    }

    start() {
      this.init();
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended') this.ctx.resume();
      if (this.started) return;
      this.started = true;
      this.nextNoteTime = this.ctx.currentTime + 0.08;
      this.timer = setInterval(() => this.scheduler(), 80);
    }

    scheduler() {
      if (!this.ctx) return;
      while (this.nextNoteTime < this.ctx.currentTime + 0.25) {
        this.playStep(this.barIdx, this.stepIdx, this.nextNoteTime);
        this.nextNoteTime += this.beatDur / 2;
        this.stepIdx++;
        if (this.stepIdx >= 8) {
          this.stepIdx = 0;
          this.barIdx = (this.barIdx + 1) % this.chords.length;
        }
      }
    }

    playStep(bar, step, t) {
      const chord = this.chords[bar];
      if (step === 0) {
        const dur = this.beatDur * 4.4;
        chord.pad.forEach(freq => {
          [-6, 6].forEach(det => {
            const osc = this.ctx.createOscillator();
            const flt = this.ctx.createBiquadFilter();
            const g = this.ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(freq, t);
            osc.detune.setValueAtTime(det, t);
            flt.type = 'lowpass';
            flt.frequency.setValueAtTime(520, t);
            g.gain.setValueAtTime(0.0001, t);
            g.gain.linearRampToValueAtTime(0.022, t + 0.6);
            g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
            osc.connect(flt); flt.connect(g); g.connect(this.master);
            osc.start(t); osc.stop(t + dur + 0.1);
          });
        });
        const b = this.ctx.createOscillator();
        const bg = this.ctx.createGain();
        b.type = 'sine';
        b.frequency.setValueAtTime(chord.bass, t);
        bg.gain.setValueAtTime(0.0001, t);
        bg.gain.linearRampToValueAtTime(0.11, t + 0.25);
        bg.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        b.connect(bg); bg.connect(this.master);
        b.start(t); b.stop(t + dur + 0.1);
      }

      const arpNote = chord.arp[step % chord.arp.length] * (step >= 4 ? 2 : 1);
      this.bellTone(arpNote, t, 0.032, 1.3);

      if (step % 2 === 0) {
        const mFreq = this.melody[bar][step / 2];
        if (mFreq > 0) this.bellTone(mFreq, t, 0.055, 2.2);
      }
    }

    bellTone(freq, t, vol, dur) {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g); g.connect(this.master);
      osc.start(t); osc.stop(t + dur + 0.05);
    }

    fadeOut(sec) {
      if (!this.ctx || !this.master) return;
      const t = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setValueAtTime(this.master.gain.value, t);
      this.master.gain.linearRampToValueAtTime(0.0001, t + sec);
      setTimeout(() => { clearInterval(this.timer); this.started = false; }, sec * 1000 + 200);
    }

    pluckThread() {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      if (now - this.lastPluck < 0.09) return;
      this.lastPluck = now;
      const chord = this.chords[this.barIdx];
      const f = chord.arp[Math.floor(Math.random() * chord.arp.length)] * (Math.random() < 0.4 ? 2 : 1);
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.025, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
      osc.connect(g); g.connect(this.master);
      osc.start(now); osc.stop(now + 0.7);
    }

    playNameRun(progress) {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const notes = [587.33, 659.25, 739.99, 880.00, 987.77, 1174.66, 1318.51, 1479.98];
      const idx = clamp(Math.floor(progress * notes.length), 0, notes.length - 1);
      this.bellTone(notes[idx], this.ctx.currentTime, 0.04, 1.4);
    }
  }
  const audio = new LullabyAudio();

  // --- Sky Assets ---
  let stars = [];
  let driftingClouds = [];
  let cloudBank = [];
  let glitter = [];
  let bursts = [];
  let finishSparkles = [];

  function makeCloudSprite(w, h, baseColor, alpha) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d');
    const puffs = 7;
    for (let i = 0; i < puffs; i++) {
      const px = w * (0.25 + 0.5 * (i / (puffs - 1))) + (Math.random() - 0.5) * w * 0.08;
      const py = h * (0.48 + (Math.random() - 0.5) * 0.12);
      const r = Math.min(w * 0.22, h * 0.42) * (0.75 + Math.random() * 0.35);
      const g = x.createRadialGradient(px, py, r * 0.1, px, py, r);
      g.addColorStop(0, `rgba(${baseColor}, ${alpha})`);
      g.addColorStop(0.55, `rgba(${baseColor}, ${alpha * 0.45})`);
      g.addColorStop(1, `rgba(${baseColor}, 0)`);
      x.fillStyle = g;
      x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill();
    }
    return c;
  }

  function initSky() {
    stars = [];
    const starCount = isPhone() ? 180 : 320;
    for (let i = 0; i < starCount; i++) {
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H * 0.88,
        r: Math.random() < 0.12 ? 1.8 + Math.random() * 1.4 : 0.6 + Math.random() * 1.1,
        twinkle: Math.random() < 0.16,
        phase: Math.random() * Math.PI * 2,
        speed: 0.7 + Math.random() * 1.8,
        tint: Math.random() < 0.25 ? '#ffd6f0' : (Math.random() < 0.25 ? '#cfe4ff' : '#ffffff')
      });
    }

    driftingClouds = [];
    for (let i = 0; i < 6; i++) {
      const cw = 260 + Math.random() * 240;
      const ch = 120 + Math.random() * 70;
      driftingClouds.push({
        sprite: makeCloudSprite(cw, ch, '135, 118, 175', 0.12),
        x: Math.random() * (W + cw) - cw * 0.5,
        y: H * (0.08 + Math.random() * 0.52),
        speed: 4 + Math.random() * 8
      });
    }

    cloudBank = [];
    const bankCount = isPhone() ? 8 : 13;
    for (let i = 0; i < bankCount; i++) {
      const cw = 220 + Math.random() * 180;
      const ch = 140 + Math.random() * 80;
      cloudBank.push({
        sprite: makeCloudSprite(cw, ch, i % 2 === 0 ? '96, 72, 130' : '118, 86, 148', 0.42),
        x: (i / (bankCount - 1)) * (W + cw * 0.4) - cw * 0.6,
        y: H - ch * 0.72 + (Math.random() - 0.5) * 26,
        phase: Math.random() * Math.PI * 2
      });
    }

    glitter = [];
    const gCount = isPhone() ? 38 : 65;
    for (let i = 0; i < gCount; i++) {
      glitter.push({
        x: Math.random() * W,
        y: Math.random() * H,
        vy: -10 - Math.random() * 22,
        vx: (Math.random() - 0.5) * 8,
        r: 1 + Math.random() * 1.8,
        color: Math.random() < 0.5 ? '#ffd98a' : '#ff9ad5',
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  // --- Cupid Pre-rendered Sprite Frames (24 flap frames) ---
  const CUPID_FRAMES = 24;
  const CUPID_SIZE = 96;
  let cupidSprites = [];

  function buildCupidSprites() {
    cupidSprites = [];
    for (let f = 0; f < CUPID_FRAMES; f++) {
      const c = document.createElement('canvas');
      c.width = CUPID_SIZE; c.height = CUPID_SIZE;
      const g = c.getContext('2d');
      const cx = CUPID_SIZE / 2, cy = CUPID_SIZE / 2 + 2;
      const flap = Math.sin((f / CUPID_FRAMES) * Math.PI * 2) * 0.42;

      const glow = g.createRadialGradient(cx, cy, 4, cx, cy, 42);
      glow.addColorStop(0, 'rgba(255, 180, 220, 0.36)');
      glow.addColorStop(0.55, 'rgba(255, 140, 200, 0.12)');
      glow.addColorStop(1, 'rgba(255, 140, 200, 0)');
      g.fillStyle = glow;
      g.beginPath(); g.arc(cx, cy, 42, 0, Math.PI * 2); g.fill();

      [-1, 1].forEach(side => {
        g.save();
        g.translate(cx + side * 6, cy - 2);
        g.rotate(side * (0.25 + flap));
        g.fillStyle = '#fff5fa';
        g.strokeStyle = 'rgba(240, 195, 225, 0.75)';
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(0, 0);
        g.quadraticCurveTo(side * 22, -16, side * 30, -4);
        g.quadraticCurveTo(side * 22, 6, side * 12, 8);
        g.quadraticCurveTo(side * 6, 10, 0, 5);
        g.closePath(); g.fill(); g.stroke();
        g.restore();
      });

      g.fillStyle = '#ffbfd2';
      g.beginPath(); g.ellipse(cx, cy + 8, 8.5, 10, 0, 0, Math.PI * 2); g.fill();

      g.strokeStyle = '#c59bff';
      g.lineWidth = 4; g.lineCap = 'round';
      g.beginPath(); g.moveTo(cx - 7, cy + 2); g.lineTo(cx + 8, cy + 14); g.stroke();

      g.fillStyle = '#ffc7d8';
      g.beginPath(); g.arc(cx, cy - 7, 11.5, 0, Math.PI * 2); g.fill();

      g.fillStyle = '#ffd470';
      [[-8, -14, 5], [-3, -17.5, 5.2], [3, -17.5, 5], [8, -14, 4.8], [-10, -9, 3.8], [10, -9, 3.8]].forEach(([ox, oy, r]) => {
        g.beginPath(); g.arc(cx + ox, cy + oy, r, 0, Math.PI * 2); g.fill();
      });

      [-4, 4].forEach(ox => {
        g.fillStyle = '#2b1630';
        g.beginPath(); g.arc(cx + ox, cy - 6.5, 2.2, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#ffffff';
        g.beginPath(); g.arc(cx + ox - 0.7, cy - 7.3, 0.9, 0, Math.PI * 2); g.fill();
      });

      g.fillStyle = 'rgba(255, 115, 155, 0.55)';
      g.beginPath(); g.ellipse(cx - 6.8, cy - 3.5, 2.6, 1.5, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(cx + 6.8, cy - 3.5, 2.6, 1.5, 0, 0, Math.PI * 2); g.fill();

      g.strokeStyle = '#a84b68'; g.lineWidth = 1.2;
      g.beginPath(); g.arc(cx, cy - 4.2, 2.4, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();

      g.strokeStyle = '#ffe07a'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(cx + 6, cy + 7); g.lineTo(cx + 26, cy + 2); g.stroke();

      const hx = cx + 27, hy = cy + 1.5;
      g.fillStyle = '#ff6ab4';
      g.beginPath();
      g.arc(hx - 1.8, hy - 1.2, 2.1, 0, Math.PI * 2);
      g.arc(hx + 1.8, hy - 1.2, 2.1, 0, Math.PI * 2);
      g.moveTo(hx - 3.7, hy - 0.4); g.lineTo(hx, hy + 4.2); g.lineTo(hx + 3.7, hy - 0.4);
      g.fill();

      cupidSprites.push(c);
    }
  }
  buildCupidSprites();

  // --- Structure-Tensor Thread Weaver + Polished Final Portrait ---
  let sourceImage = null;
  let portraitBox = { x: 0, y: 0, w: 320, h: 400 };
  let threads = [];
  let weaveCanvas = document.createElement('canvas');
  let weaveCtx = weaveCanvas.getContext('2d');
  let polishCanvas = document.createElement('canvas');
  let polishCtx = polishCanvas.getContext('2d');
  let glowCanvas = document.createElement('canvas');
  let glowCtx = glowCanvas.getContext('2d');
  let lastGlowRefresh = 0;
  let polishAlpha = 0;

  let nameCanvas = document.createElement('canvas');
  let nameCtx = nameCanvas.getContext('2d');
  let revealCanvas = document.createElement('canvas');
  let revealCtx = revealCanvas.getContext('2d');
  let nameStrokes = [];
  let nameBox = { x: 0, y: 0, w: 300, h: 90 };

  function buildCleanMatte(img, targetMax = 460) {
    const scale = targetMax / Math.max(img.width, img.height);
    const aw = Math.max(64, Math.round(img.width * scale));
    const ah = Math.max(64, Math.round(img.height * scale));
    const off = document.createElement('canvas');
    off.width = aw; off.height = ah;
    const ox = off.getContext('2d');
    ox.drawImage(img, 0, 0, aw, ah);
    const id = ox.getImageData(0, 0, aw, ah);
    const d = id.data;

    let br = 0, bg = 0, bb = 0, bCount = 0;
    for (let x = 0; x < aw; x++) {
      const i = x * 4;
      br += d[i]; bg += d[i + 1]; bb += d[i + 2]; bCount++;
    }
    for (let y = 0; y < Math.floor(ah * 0.55); y++) {
      [0, aw - 1].forEach(x => {
        const i = (y * aw + x) * 4;
        br += d[i]; bg += d[i + 1]; bb += d[i + 2]; bCount++;
      });
    }
    const B = [br / bCount, bg / bCount, bb / bCount];
    const distB = (i) => {
      const dr = d[i] - B[0], dg = d[i + 1] - B[1], db = d[i + 2] - B[2];
      return Math.sqrt(dr * dr + dg * dg + db * db);
    };

    const isBg = new Uint8Array(aw * ah);
    const q = new Int32Array(aw * ah);
    let qh = 0, qt = 0;
    const pushIf = (x, y) => {
      if (x < 0 || x >= aw || y < 0 || y >= ah) return;
      const p = y * aw + x;
      if (isBg[p]) return;
      if (distB(p * 4) < 52) { isBg[p] = 1; q[qt++] = p; }
    };
    for (let x = 0; x < aw; x++) pushIf(x, 0);
    for (let y = 0; y < ah; y++) { pushIf(0, y); pushIf(aw - 1, y); }
    while (qh < qt) {
      const p = q[qh++];
      const x = p % aw, y = (p / aw) | 0;
      pushIf(x - 1, y); pushIf(x + 1, y);
      pushIf(x, y - 1); pushIf(x, y + 1);
    }

    const alpha = new Float32Array(aw * ah);
    const rgb = new Float32Array(aw * ah * 3);

    for (let y = 0; y < ah; y++) {
      for (let x = 0; x < aw; x++) {
        const p = y * aw + x;
        const i = p * 4;
        let a = isBg[p] ? 0 : 1;

        const fy = y / ah, fx = x / aw;
        if (fy > 0.89) a *= 1 - smoothstep(0.89, 1.0, fy);
        if (fx < 0.15) a *= smoothstep(0, 0.15, fx);
        if (fx > 0.85) a *= 1 - smoothstep(0.85, 1.0, fx);

        alpha[p] = a;
        rgb[p * 3] = d[i];
        rgb[p * 3 + 1] = d[i + 1];
        rgb[p * 3 + 2] = d[i + 2];
      }
    }
    return { w: aw, h: ah, alpha, rgb };
  }

  function generatePortraitThreads(img) {
    let matte = null;
    try { matte = buildCleanMatte(img, 460); } catch (e) { matte = null; }   // blocked when opened straight from a folder
    const w = matte ? matte.w : img.width, h = matte ? matte.h : img.height;

    const maxW = isPhone() ? W * 0.90 : W * 0.62;
    const maxH = isPhone() ? H * 0.58 : H * 0.68;
    const scale = Math.min(maxW / w, maxH / h);
    const pw = Math.round(w * scale);
    const ph = Math.round(h * scale);
    const px = Math.round((W - pw) / 2);
    const py = Math.round(isPhone() ? Math.max(H * 0.14, (H - ph - Math.min(H * 0.22, 160)) / 2) : Math.max(H * 0.06, (H - ph - Math.min(H * 0.18, 150)) / 2));
    portraitBox = { x: px, y: py, w: pw, h: ph };

    weaveCanvas.width = pw; weaveCanvas.height = ph;
    weaveCtx.clearRect(0, 0, pw, ph);
    glowCanvas.width = Math.max(32, Math.round(pw * 0.14));
    glowCanvas.height = Math.max(32, Math.round(ph * 0.14));

    // Clean, soft-feathered final image for the finished polish layer
    polishCanvas.width = pw; polishCanvas.height = ph;
    polishCtx.clearRect(0, 0, pw, ph);
    polishCtx.drawImage(img, 0, 0, pw, ph);
    polishCtx.save();
    polishCtx.globalCompositeOperation = 'destination-in';
    const vGrad = polishCtx.createLinearGradient(0, 0, 0, ph);
    vGrad.addColorStop(0, 'rgba(0,0,0,1)');
    vGrad.addColorStop(0.89, 'rgba(0,0,0,1)');
    vGrad.addColorStop(1, 'rgba(0,0,0,0)');
    polishCtx.fillStyle = vGrad;
    polishCtx.fillRect(0, 0, pw, ph);
    const hGrad = polishCtx.createLinearGradient(0, 0, pw, 0);
    hGrad.addColorStop(0, 'rgba(0,0,0,0)');
    hGrad.addColorStop(0.15, 'rgba(0,0,0,1)');
    hGrad.addColorStop(0.85, 'rgba(0,0,0,1)');
    hGrad.addColorStop(1, 'rgba(0,0,0,0)');
    polishCtx.fillStyle = hGrad;
    polishCtx.fillRect(0, 0, pw, ph);
    polishCtx.restore();

    if (!matte) { threads = []; return; }          // no weaving possible → the clean portrait just fades in
    const { alpha, rgb } = matte;

    const lum = new Float32Array(w * h);
    for (let p = 0; p < w * h; p++) {
      lum[p] = 0.299 * rgb[p * 3] + 0.587 * rgb[p * 3 + 1] + 0.114 * rgb[p * 3 + 2];
    }
    const Jxx = new Float32Array(w * h), Jxy = new Float32Array(w * h), Jyy = new Float32Array(w * h), gradMag = new Float32Array(w * h);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const p = y * w + x;
        const gx = -lum[p - w - 1] + lum[p - w + 1] - 2 * lum[p - 1] + 2 * lum[p + 1] - lum[p + w - 1] + lum[p + w + 1];
        const gy = -lum[p - w - 1] - 2 * lum[p - w] - lum[p - w + 1] + lum[p + w - 1] + 2 * lum[p + w] + lum[p + w + 1];
        Jxx[p] = gx * gx; Jxy[p] = gx * gy; Jyy[p] = gy * gy;
        gradMag[p] = Math.sqrt(gx * gx + gy * gy);
      }
    }
    const blurTensor = (arr) => {
      const out = new Float32Array(w * h);
      for (let y = 2; y < h - 2; y++) {
        for (let x = 2; x < w - 2; x++) {
          let s = 0;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += arr[(y + dy) * w + (x + dx)];
          out[y * w + x] = s / 9;
        }
      }
      return out;
    };
    const Sxx = blurTensor(Jxx), Sxy = blurTensor(Jxy), Syy = blurTensor(Jyy);

    const mags = [];
    for (let p = 0; p < w * h; p += 4) if (alpha[p] > 0.35) mags.push(gradMag[p]);
    mags.sort((a, b) => a - b);
    const edgeThreshold = mags.length ? mags[Math.floor(mags.length * 0.72)] : 28;

    function getFlow(ax, ay) {
      const p = clamp(Math.round(ay), 1, h - 2) * w + clamp(Math.round(ax), 1, w - 2);
      const theta = 0.5 * Math.atan2(2 * Sxy[p], Sxx[p] - Syy[p]);
      return [Math.cos(theta + Math.PI / 2), Math.sin(theta + Math.PI / 2)];
    }

    function cleanColor(r, g, b) {
      const lift = (v) => clamp((v - 128) * 1.07 + 128, 0, 255);
      return `rgb(${lift(r) | 0},${lift(g) | 0},${lift(b) | 0})`;
    }

    const allThreads = [];
    let seedCounter = 1;

    function addPass(spacing, width, baseAlpha, maxSteps, stepLen, edgeOnly = false) {
      for (let sy = 0; sy < ph; sy += spacing) {
        for (let sx = 0; sx < pw; sx += spacing) {
          seedCounter++;
          const jx = sx + (rand(seedCounter * 1.3) - 0.5) * spacing * 0.45;
          const jy = sy + (rand(seedCounter * 2.7) - 0.5) * spacing * 0.45;
          const ax = jx / scale, ay = jy / scale;
          const p = clamp(Math.round(ay), 0, h - 1) * w + clamp(Math.round(ax), 0, w - 1);
          const a0 = alpha[p];
          if (a0 < 0.14 || (edgeOnly && gradMag[p] < edgeThreshold)) continue;

          const r0 = rgb[p * 3], g0 = rgb[p * 3 + 1], b0 = rgb[p * 3 + 2];
          let sumR = r0, sumG = g0, sumB = b0, cnt = 1;
          const pts = [{ x: jx, y: jy }];
          let cx = ax, cy = ay, prevDx = 0, prevDy = 0;

          for (let s = 0; s < maxSteps; s++) {
            const [dx, dy] = getFlow(cx, cy);
            const dot = dx * prevDx + dy * prevDy;
            const ndx = (s > 0 && dot < 0) ? -dx : dx;
            const ndy = (s > 0 && dot < 0) ? -dy : dy;
            prevDx = ndx; prevDy = ndy;
            cx += ndx * stepLen; cy += ndy * stepLen;
            if (cx < 0 || cx >= w || cy < 0 || cy >= h) break;
            const np = Math.round(cy) * w + Math.round(cx);
            if (alpha[np] < 0.10) break;
            const nr = rgb[np * 3], ng = rgb[np * 3 + 1], nb = rgb[np * 3 + 2];
            if (Math.abs(nr - r0) + Math.abs(ng - g0) + Math.abs(nb - b0) > 64) break;
            sumR += nr; sumG += ng; sumB += nb; cnt++;
            pts.push({ x: cx * scale, y: cy * scale });
          }
          if (pts.length < 2) continue;
          allThreads.push({
            pts,
            color: cleanColor(sumR / cnt, sumG / cnt, sumB / cnt),
            width,
            alpha: baseAlpha * clamp(Math.pow(a0, 0.55), 0.25, 1),
            hx: clamp(Math.floor((jx / pw) * 127), 0, 127),
            hy: clamp(Math.floor((jy / ph) * 127), 0, 127)
          });
        }
      }
    }

    addPass(3.2, 3.0, 0.78, 10, 1.25, false);
    addPass(2.2, 1.45, 0.96, 12, 1.1, false);
    addPass(1.8, 1.1, 1.00, 8, 0.95, true);

    allThreads.forEach(t => { t.hIdx = hilbertIndex(t.hx, t.hy, 7); });
    allThreads.sort((a, b) => a.hIdx - b.hIdx);
    threads = allThreads;
  }

  // --- Script Name Rendering + Zhang-Suen Thinning ---
  function prepareName(text) {
    const FAM = '"Great Vibes", "Brush Script MT", "Segoe Script", "Apple Chancery", "Snell Roundhand", cursive';
    // Split into 2 lines: "Happy Birthday" on line 1, name on line 2
    const trimmed = String(text || '').trim();
    let lines = [trimmed];
    if (trimmed.includes('\n')) {
      lines = trimmed.split('\n').map(s => s.trim()).filter(Boolean);
    } else if (/^happy\s+birthday\s+/i.test(trimmed)) {
      const m = trimmed.match(/^(happy\s+birthday)\s+(.+)$/i);
      if (m) lines = [m[1], m[2]];
    }
    const maxLineLen = Math.max(...lines.map(l => l.length));
    const cw = Math.max(320, Math.round(W * 0.94));
    let fontSize = Math.round(Math.min(isPhone() ? H * 0.085 : H * 0.105, (W * 0.88) / Math.max(6, maxLineLen * 0.48)));
    nameCtx.font = `${fontSize}px ${FAM}`;
    while (fontSize > 20 && lines.some(l => nameCtx.measureText(l).width > cw * 0.88)) {
      fontSize -= 2;
      nameCtx.font = `${fontSize}px ${FAM}`;
    }
    const lineGap = Math.round(fontSize * 1.18);
    const ch = Math.round(fontSize * 0.85 + lineGap * lines.length);
    nameCanvas.width = cw; nameCanvas.height = ch;
    revealCanvas.width = cw; revealCanvas.height = ch;
    revealCtx.clearRect(0, 0, cw, ch);

    nameCtx.clearRect(0, 0, cw, ch);
    nameCtx.font = `${fontSize}px ${FAM}`;
    nameCtx.textAlign = 'center';
    nameCtx.textBaseline = 'middle';

    const grad = nameCtx.createLinearGradient(cw * 0.15, 0, cw * 0.85, ch);
    grad.addColorStop(0, '#ff8fd2');
    grad.addColorStop(0.5, '#ffe08a');
    grad.addColorStop(1, '#c89bff');

    const startY = ch / 2 - ((lines.length - 1) * lineGap) / 2;
    lines.forEach((line, idx) => {
      const ly = startY + idx * lineGap;
      nameCtx.shadowColor = 'rgba(255, 160, 220, 0.95)';
      nameCtx.shadowBlur = 18;
      nameCtx.fillStyle = grad;
      nameCtx.fillText(line, cw / 2, ly);

      nameCtx.shadowBlur = 0;
      nameCtx.strokeStyle = 'rgba(255, 240, 248, 0.65)';
      nameCtx.lineWidth = 1.2;
      nameCtx.strokeText(line, cw / 2, ly);
    });

    nameBox = {
      x: Math.round((W - cw) / 2),
      y: Math.round(Math.min(H - ch - (isPhone() ? 32 : 20), portraitBox.y + portraitBox.h + (isPhone() ? 14 : 10))),
      w: cw,
      h: ch
    };

    const s = 0.5;
    const tw = Math.max(60, Math.round(cw * s));
    const th = Math.max(30, Math.round(ch * s));
    const tmp = document.createElement('canvas');
    tmp.width = tw; tmp.height = th;
    const tx = tmp.getContext('2d');
    tx.drawImage(nameCanvas, 0, 0, tw, th);
    const id = tx.getImageData(0, 0, tw, th).data;
    const bin = new Uint8Array(tw * th);
    for (let p = 0; p < tw * th; p++) bin[p] = id[p * 4 + 3] > 90 ? 1 : 0;

    for (let iter = 0; iter < 18; iter++) {
      let changed = false;
      for (let step = 0; step < 2; step++) {
        const toDel = [];
        for (let y = 1; y < th - 1; y++) {
          for (let x = 1; x < tw - 1; x++) {
            const p = y * tw + x;
            if (!bin[p]) continue;
            const p2 = bin[p - tw], p3 = bin[p - tw + 1], p4 = bin[p + 1], p5 = bin[p + tw + 1];
            const p6 = bin[p + tw], p7 = bin[p + tw - 1], p8 = bin[p - 1], p9 = bin[p - tw - 1];
            const B = p2 + p3 + p4 + p5 + p6 + p7 + p8 + p9;
            if (B < 2 || B > 6) continue;
            const seq = [p2, p3, p4, p5, p6, p7, p8, p9, p2];
            let A = 0;
            for (let k = 0; k < 8; k++) if (seq[k] === 0 && seq[k + 1] === 1) A++;
            if (A !== 1) continue;
            if (step === 0 ? (p2 * p4 * p6 === 0 && p4 * p6 * p8 === 0) : (p2 * p4 * p8 === 0 && p2 * p6 * p8 === 0)) {
              toDel.push(p);
            }
          }
        }
        if (toDel.length) { changed = true; for (const p of toDel) bin[p] = 0; }
      }
      if (!changed) break;
    }

    const visited = new Uint8Array(tw * th);
    const strokes = [];
    for (let x = 0; x < tw; x++) {
      for (let y = 0; y < th; y++) {
        const p = y * tw + x;
        if (!bin[p] || visited[p]) continue;
        const stroke = [];
        let cx = x, cy = y;
        for (let guard = 0; guard < 180; guard++) {
          visited[cy * tw + cx] = 1;
          stroke.push({ x: nameBox.x + cx / s, y: nameBox.y + cy / s });
          let found = false;
          for (let dy = -1; dy <= 1 && !found; dy++) {
            for (let dx = -1; dx <= 1 && !found; dx++) {
              if (dx === 0 && dy === 0) continue;
              const nx = cx + dx, ny = cy + dy;
              if (nx < 0 || nx >= tw || ny < 0 || ny >= th) continue;
              const np = ny * tw + nx;
              if (bin[np] && !visited[np]) { cx = nx; cy = ny; found = true; }
            }
          }
          if (!found) break;
        }
        if (stroke.length > 2) strokes.push(stroke);
      }
    }
    strokes.sort((a, b) => a[0].x - b[0].x);
    nameStrokes = strokes;
  }

  // --- Cupids ---
  let cupids = [];
  let phase = 'weaving';
  let phaseTime = 0;
  let weaveElapsed = 0;
  let writeProgress = 0;
  let writerIdx = 0;
  let lastPenX = 0, lastPenY = 0;

  function initCupids() {
    const count = isPhone() ? 16 : 28;
    const perCupid = Math.ceil(threads.length / count);
    cupids = [];
    for (let i = 0; i < count; i++) {
      const side = i % 4;
      const sx = side === 0 ? -60 : side === 1 ? W + 60 : Math.random() * W;
      const sy = side === 2 ? -60 : side === 3 ? H + 60 : Math.random() * H;
      cupids.push({
        id: i,
        x: sx, y: sy, vx: 0, vy: 0,
        tx: W / 2, ty: H / 2,
        facing: 1, tilt: 0,
        flapPhase: Math.random() * CUPID_FRAMES,
        startIdx: i * perCupid,
        endIdx: Math.min(threads.length, (i + 1) * perCupid),
        curIdx: i * perCupid,
        exitX: sx < W / 2 ? -140 : W + 140,
        exitY: Math.random() * H * 0.7 - 60,
        isWriter: i === 0
      });
    }
    writerIdx = 0;
  }

  function stepSpring(c, tx, ty, dt, omega = 6.5) {
    const steps = 3, h = dt / steps;
    for (let s = 0; s < steps; s++) {
      const ax = -omega * omega * (c.x - tx) - 2 * omega * c.vx;
      const ay = -omega * omega * (c.y - ty) - 2 * omega * c.vy;
      c.vx += ax * h; c.vy += ay * h;
      c.x += c.vx * h; c.y += c.vy * h;
    }
    c.facing = lerp(c.facing, c.vx >= -6 ? 1 : -1, Math.min(1, dt * 4));
    c.tilt = clamp(c.vx * 0.0012, -0.28, 0.28);
  }

  function drawThread(t) {
    if (!t || t.pts.length < 2) return;
    weaveCtx.save();
    weaveCtx.strokeStyle = t.color;
    weaveCtx.lineWidth = t.width;
    weaveCtx.globalAlpha = t.alpha;
    weaveCtx.lineCap = 'round'; weaveCtx.lineJoin = 'round';
    weaveCtx.beginPath();
    weaveCtx.moveTo(t.pts[0].x, t.pts[0].y);
    for (let i = 1; i < t.pts.length; i++) weaveCtx.lineTo(t.pts[i].x, t.pts[i].y);
    weaveCtx.stroke();
    weaveCtx.restore();
  }

  function refreshGlow() {
    glowCtx.clearRect(0, 0, glowCanvas.width, glowCanvas.height);
    glowCtx.filter = 'blur(4px)';
    glowCtx.drawImage(weaveCanvas, 0, 0, glowCanvas.width, glowCanvas.height);
    glowCtx.filter = 'none';
  }

  function finishWeaveImmediately() {
    for (const c of cupids) while (c.curIdx < c.endIdx) drawThread(threads[c.curIdx++]);
    refreshGlow();
    enterBloom();
  }

  function enterBloom() {
    phase = 'bloom';
    phaseTime = 0;
    finishSparkles = [];
    for (let i = 0; i < 95; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 140;
      finishSparkles.push({
        x: portraitBox.x + portraitBox.w * 0.5,
        y: portraitBox.y + portraitBox.h * 0.48,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        r: 1.5 + Math.random() * 2.8,
        life: 1,
        color: Math.random() < 0.5 ? '#ffd87e' : '#ff92d0'
      });
    }
  }

  function startShow() {
    if (!sourceImage) return;
    weaveCtx.clearRect(0, 0, weaveCanvas.width, weaveCanvas.height);
    glowCtx.clearRect(0, 0, glowCanvas.width, glowCanvas.height);
    revealCtx.clearRect(0, 0, revealCanvas.width, revealCanvas.height);
    polishAlpha = 0;
    initCupids();
    phase = 'weaving';
    phaseTime = 0;
    weaveElapsed = 0;
    writeProgress = 0;
    if (!threads.length) enterBloom();
  }

  function spawnHeartBurst(x, y) {
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 35 + Math.random() * 95;
      bursts.push({
        x, y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 45,
        size: 6 + Math.random() * 7, life: 1,
        color: Math.random() < 0.5 ? '#ff82c4' : '#ffd88a'
      });
    }
  }

  let lastTs = performance.now();
  function frame(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    const tSec = ts / 1000;

    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#06060f'); sky.addColorStop(0.55, '#120a24'); sky.addColorStop(1, '#24113a');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

    const haze1 = ctx.createRadialGradient(W * 0.25, H * 0.25, 10, W * 0.25, H * 0.25, Math.max(W, H) * 0.48);
    haze1.addColorStop(0, 'rgba(65, 100, 195, 0.14)'); haze1.addColorStop(1, 'rgba(65, 100, 195, 0)');
    ctx.fillStyle = haze1; ctx.fillRect(0, 0, W, H);

    const haze2 = ctx.createRadialGradient(W * 0.78, H * 0.38, 10, W * 0.78, H * 0.38, Math.max(W, H) * 0.46);
    haze2.addColorStop(0, 'rgba(180, 72, 165, 0.13)'); haze2.addColorStop(1, 'rgba(180, 72, 165, 0)');
    ctx.fillStyle = haze2; ctx.fillRect(0, 0, W, H);

    const pGlow = ctx.createRadialGradient(
      portraitBox.x + portraitBox.w / 2, portraitBox.y + portraitBox.h / 2, 20,
      portraitBox.x + portraitBox.w / 2, portraitBox.y + portraitBox.h / 2, Math.max(portraitBox.w, portraitBox.h) * 0.72
    );
    pGlow.addColorStop(0, 'rgba(155, 100, 225, 0.22)'); pGlow.addColorStop(1, 'rgba(155, 100, 225, 0)');
    ctx.fillStyle = pGlow; ctx.fillRect(0, 0, W, H);

    for (const s of stars) {
      const tw = 0.55 + 0.45 * Math.sin(tSec * s.speed + s.phase);
      ctx.globalAlpha = s.twinkle ? tw : 0.45 + 0.35 * tw;
      ctx.fillStyle = s.tint;
      if (s.twinkle) {
        const len = s.r * (2.6 + tw * 2.2);
        ctx.beginPath();
        ctx.moveTo(s.x, s.y - len); ctx.lineTo(s.x + s.r * 0.45, s.y - s.r * 0.45);
        ctx.lineTo(s.x + len, s.y); ctx.lineTo(s.x + s.r * 0.45, s.y + s.r * 0.45);
        ctx.lineTo(s.x, s.y + len); ctx.lineTo(s.x - s.r * 0.45, s.y + s.r * 0.45);
        ctx.lineTo(s.x - len, s.y); ctx.lineTo(s.x - s.r * 0.45, s.y - s.r * 0.45);
        ctx.closePath(); ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    for (const cl of driftingClouds) {
      cl.x += cl.speed * dt;
      if (cl.x > W + 120) cl.x = -cl.sprite.width - 60;
      ctx.drawImage(cl.sprite, cl.x, cl.y);
    }

    phaseTime += dt;
    let driftAlpha = 1, driftY = 0;

    if (phase === 'weaving') {
      weaveElapsed += dt;
      const weaveProgress = clamp(weaveElapsed / WEAVE_DURATION, 0, 1);
      for (const c of cupids) {
        const desiredIdx = c.startIdx + Math.floor(weaveProgress * (c.endIdx - c.startIdx));
        while (c.curIdx < desiredIdx && c.curIdx < c.endIdx) {
          drawThread(threads[c.curIdx++]);
          if (Math.random() < 0.015) audio.pluckThread();
        }
        const activeT = threads[Math.min(c.curIdx, c.endIdx - 1)];
        if (activeT && activeT.pts.length) {
          const pt = activeT.pts[activeT.pts.length - 1];
          c.tx = portraitBox.x + pt.x - 16;
          c.ty = portraitBox.y + pt.y - 6;
        }
        stepSpring(c, c.tx, c.ty, dt, 6.2);
      }
      if (ts - lastGlowRefresh > 250) { refreshGlow(); lastGlowRefresh = ts; }
      if (weaveProgress >= 1) { refreshGlow(); enterBloom(); }
    } else if (phase === 'bloom') {
      polishAlpha = clamp(polishAlpha + dt * 1.1, 0, 1);
      for (const c of cupids) {
        if (!c.isWriter) stepSpring(c, c.exitX, c.exitY, dt, 3.8);
        else stepSpring(c, nameBox.x + nameBox.w * 0.2, nameBox.y - 28, dt, 4.5);
      }
      if (phaseTime > 1.8) { phase = 'writing'; phaseTime = 0; writeProgress = 0; }
    } else if (phase === 'writing') {
      polishAlpha = clamp(polishAlpha + dt * 1.4, 0, 1);
      const writeDur = 5.4;
      writeProgress = clamp(phaseTime / writeDur, 0, 1);
      const totalPts = nameStrokes.reduce((acc, s) => acc + s.length, 0) || 1;
      const targetPtCount = Math.floor(writeProgress * totalPts);

      revealCtx.fillStyle = '#ffffff';
      let counted = 0;
      for (const stroke of nameStrokes) {
        for (let i = 0; i < stroke.length; i++) {
          if (counted >= targetPtCount) break;
          const p = stroke[i];
          revealCtx.beginPath();
          revealCtx.arc(p.x - nameBox.x, p.y - nameBox.y, 17, 0, Math.PI * 2);
          revealCtx.fill();
          lastPenX = p.x; lastPenY = p.y;
          counted++;
        }
      }
      if (Math.random() < 0.08) audio.playNameRun(writeProgress);

      for (const c of cupids) {
        if (!c.isWriter) stepSpring(c, c.exitX, c.exitY, dt, 3.2);
        else stepSpring(c, lastPenX - 24, lastPenY - 46, dt, 7.5);
      }
      if (writeProgress >= 1) {
        revealCtx.fillStyle = '#ffffff';
        revealCtx.fillRect(0, 0, revealCanvas.width, revealCanvas.height);
        phase = 'hold'; phaseTime = 0;
      }
    } else if (phase === 'hold') {
      polishAlpha = 1;
      const writer = cupids[writerIdx];
      if (writer) stepSpring(writer, W + 160, -80, dt, 2.8);
      if (phaseTime > HOLD_AFTER_NAME) finish();
    } else if (phase === 'done') {
      polishAlpha = 1;
      for (const c of cupids) if (c.isWriter) stepSpring(c, W + 160, -80, dt, 2.8);
    }

    if (weaveCanvas.width > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const bloomBoost = phase === 'bloom' ? (0.26 + 0.2 * Math.sin(phaseTime * Math.PI / 1.8)) : 0.1;
      ctx.globalAlpha = driftAlpha * bloomBoost;
      ctx.drawImage(glowCanvas, portraitBox.x, portraitBox.y + driftY, portraitBox.w, portraitBox.h);
      ctx.globalCompositeOperation = 'source-over';

      // Woven threads layer (fades out softly as the clean polished portrait settles)
      ctx.globalAlpha = driftAlpha * (1 - polishAlpha * 0.78);
      const stripH = 3;
      for (let sy = 0; sy < portraitBox.h; sy += stripH) {
        const wave = Math.sin(tSec * 1.6 + sy * 0.035) * 1.2;
        ctx.drawImage(weaveCanvas, 0, sy, portraitBox.w, stripH, portraitBox.x + wave, portraitBox.y + sy + driftY, portraitBox.w, stripH);
      }

      // Clean polished final portrait matching the reference finish
      if (polishAlpha > 0) {
        ctx.globalAlpha = driftAlpha * polishAlpha;
        for (let sy = 0; sy < portraitBox.h; sy += stripH) {
          const wave = Math.sin(tSec * 1.6 + sy * 0.035) * 0.8;
          ctx.drawImage(polishCanvas, 0, sy, portraitBox.w, stripH, portraitBox.x + wave, portraitBox.y + sy + driftY, portraitBox.w, stripH);
        }
      }
      ctx.restore();
    }

    if (phase === 'writing' || phase === 'hold' || phase === 'done') {
      ctx.save();
      ctx.globalAlpha = driftAlpha;
      const mCanvas = document.createElement('canvas');
      mCanvas.width = nameCanvas.width; mCanvas.height = nameCanvas.height;
      const mx = mCanvas.getContext('2d');
      mx.drawImage(nameCanvas, 0, 0);
      mx.globalCompositeOperation = 'destination-in';
      mx.drawImage(revealCanvas, 0, 0);
      ctx.drawImage(mCanvas, nameBox.x, nameBox.y + driftY);
      ctx.restore();

      if (phase === 'writing') {
        const writer = cupids[writerIdx];
        if (writer) {
          ctx.save();
          ctx.strokeStyle = 'rgba(255, 224, 130, 0.85)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(writer.x + 18, writer.y + 8);
          ctx.lineTo(lastPenX, lastPenY);
          ctx.stroke();
          ctx.fillStyle = '#fff5c0';
          ctx.beginPath(); ctx.arc(lastPenX, lastPenY, 4, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }
    }

    for (const c of cupids) {
      if (phase === 'hold' && !c.isWriter) continue;
      if (c.x < -180 || c.x > W + 180 || c.y < -180 || c.y > H + 180) continue;
      c.flapPhase = (c.flapPhase + dt * 28) % CUPID_FRAMES;
      const sprite = cupidSprites[Math.floor(c.flapPhase)];
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.tilt);
      ctx.scale(c.facing >= 0 ? 1 : -1, 1);
      const sz = isPhone() ? 58 : 74;
      ctx.drawImage(sprite, -sz / 2, -sz / 2, sz, sz);
      ctx.restore();
    }

    for (const b of cloudBank) {
      const sway = Math.sin(tSec * 0.3 + b.phase) * 8;
      ctx.drawImage(b.sprite, b.x + sway, b.y);
    }

    for (const g of glitter) {
      g.y += g.vy * dt; g.x += g.vx * dt + Math.sin(tSec + g.phase) * 0.15;
      if (g.y < -10) { g.y = H + 10; g.x = Math.random() * W; }
      ctx.globalAlpha = 0.35 + 0.45 * Math.sin(tSec * 3 + g.phase);
      ctx.fillStyle = g.color;
      ctx.beginPath(); ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    for (let i = finishSparkles.length - 1; i >= 0; i--) {
      const p = finishSparkles[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 45 * dt; p.life -= dt * 0.45;
      if (p.life <= 0) { finishSparkles.splice(i, 1); continue; }
      ctx.globalAlpha = p.life; ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 50 * dt; b.life -= dt * 0.7;
      if (b.life <= 0) { bursts.splice(i, 1); continue; }
      ctx.save(); ctx.globalAlpha = b.life; ctx.fillStyle = b.color; ctx.translate(b.x, b.y);
      const s = b.size * 0.18;
      ctx.beginPath();
      ctx.arc(-2 * s, -1 * s, 2.2 * s, 0, Math.PI * 2);
      ctx.arc(2 * s, -1 * s, 2.2 * s, 0, Math.PI * 2);
      ctx.moveTo(-4 * s, 0); ctx.lineTo(0, 4.5 * s); ctx.lineTo(4 * s, 0);
      ctx.fill(); ctx.restore();
    }

  }

  /* ---------- Hooking into the website ---------- */
  function loop(ts) {
    if (!running) return;
    frame(ts);
    rafId = requestAnimationFrame(loop);
  }

  function finish() {                       // portrait + name are done → fade this window away, the page fades up
    if (finished) return;
    finished = true;
    phase = 'done';
    audio.fadeOut(2.2);
    root.classList.remove('on');
    root.classList.add('leaving');
    if (onFinish) onFinish();
    setTimeout(destroy, 2600);
  }

  function destroy() {
    running = false;
    cancelAnimationFrame(rafId);
    root.remove();
    threads = []; stars = []; driftingClouds = []; cloudBank = []; glitter = [];
    [weaveCanvas, polishCanvas, glowCanvas, nameCanvas, revealCanvas].forEach(c => { c.width = c.height = 0; });
  }

  function play(done) {
    onFinish = done;
    running = true;
    root.hidden = false;
    startShow();
    lastTs = performance.now();
    audio.start();
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('on')));
    rafId = requestAnimationFrame(loop);
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (!running || finished) return;
    if (phase === 'weaving') finishWeaveImmediately();      // tap = hurry up the weaving
    else spawnHeartBurst(e.clientX, e.clientY);
  });
  document.getElementById('introSkip').addEventListener('click', (e) => { e.stopPropagation(); finish(); });

  window.addEventListener('resize', () => {
    if (!prepared || finished) return;
    if (Math.abs(window.innerWidth - lastResizeW) < 4 && isPhone()) return;
    lastResizeW = window.innerWidth;
    resizeCanvas();
    initSky();
    generatePortraitThreads(sourceImage);
    prepareName(MESSAGE_TEXT);
    if (running) startShow();
  });

  // Load the photo now (while the gift is showing) so the show can start the moment the gift opens.
  function placeholderPortrait() {          // used only if no photo can be found, so the opening still plays
    const c = document.createElement('canvas');
    c.width = 420; c.height = 520;
    const g = c.getContext('2d');
    g.fillStyle = '#f9e3ee'; g.fillRect(0, 0, 420, 520);
    const hx = 210, hy = 250, k = 2.1;
    g.save(); g.translate(hx, hy); g.scale(k, k); g.translate(-60, -52);
    const heart = new Path2D('M60 100 C18 68 4 46 4 30 C4 14 17 5 31 5 C43 5 54 12 60 24 C66 12 77 5 89 5 C103 5 116 14 116 30 C116 46 102 68 60 100Z');
    g.lineWidth = 9; g.strokeStyle = '#ffffff'; g.lineJoin = 'round'; g.stroke(heart);
    const gr = g.createLinearGradient(0, 0, 120, 100); gr.addColorStop(0, '#ff86bd'); gr.addColorStop(1, '#e0307f');
    g.fillStyle = gr; g.fill(heart);
    g.restore();
    g.fillStyle = '#fff'; g.font = '700 150px "Great Vibes", "Brush Script MT", cursive'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText((CONFIG.herName || '♥').trim().charAt(0).toUpperCase(), hx, hy - 6);
    const im = new Image();
    return new Promise(res => { im.onload = () => res(im); im.src = c.toDataURL('image/png'); });
  }

  function loadPhoto() {
    const names = ['me', 'Me', 'my', 'photo'], exts = ['jpeg', 'jpg', 'png', 'webp'];
    const guesses = [];
    names.forEach(n => exts.forEach(e => { guesses.push(`photos/${n}.${e}`); guesses.push(`${n}.${e}`); }));
    const list = [CONFIG.introPhoto, ...guesses, ...(CONFIG.photos || []).map(p => p && p.src)]
      .filter((v, i, a) => v && a.indexOf(v) === i);
    return new Promise(done => {
      let i = 0;
      const next = async () => {
        if (i >= list.length) {
          console.warn('[opening] No photo found. Put your picture at photos/me.jpeg (or set introPhoto in config.js). Using a heart for now.');
          sourceImage = await placeholderPortrait();
          return done(true);
        }
        const im = new Image();
        im.onload = () => { sourceImage = im; done(true); };
        im.onerror = next;
        im.src = list[i++];
      };
      next();
    });
  }

  initSky();
  const ready = loadPhoto().then(async ok => {
    if (!ok) return false;
    try {
      await new Promise(r => setTimeout(r, 30));                       
      generatePortraitThreads(sourceImage);
      if (document.fonts && document.fonts.load) await Promise.race([document.fonts.load('48px "Great Vibes"'), new Promise(r => setTimeout(r, 2500))]);
      prepareName(MESSAGE_TEXT);
      prepared = true;
      return true;
    } catch (e) { console.warn('Opening skipped:', e); return false; }
  });

  window.Intro = { ready, play };
})();
