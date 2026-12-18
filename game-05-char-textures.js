'use strict';
/* game-05-char-textures.js — Karakter dokuları: dövme, yüz, kıyafet, hoodie, kot, kombin */
/* ================= GERÇEKÇİ KARAKTER DOKULARI ================= */
const _tatCache = {};
function makeTattooCanvas(seed, motifType) {
  const key = seed + ':' + motifType;
  if (_tatCache[key]) return _tatCache[key];
  const r = rng(seed), TAU = Math.PI * 2, W = 1024, H = motifType === 'neck' ? 256 : 1024;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');

  const sg = g.createLinearGradient(0, 0, W, H);
  sg.addColorStop(0, '#e3b28c'); sg.addColorStop(.5, '#d8a279'); sg.addColorStop(1, '#c89066');
  g.fillStyle = sg; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 9000; i++) { g.fillStyle = r() > .5 ? 'rgba(92,50,24,.045)' : 'rgba(255,226,198,.05)'; g.fillRect(r() * W, r() * H, 2, 2); }

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  _tatCache[key] = tex;
  return tex;
}

function makeHumanFaceTexture(seed) {
  const r = rng(seed);
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d');

  const bg = g.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, '#a66b47');
  bg.addColorStop(0.55, '#995f3e');
  bg.addColorStop(1, '#855034');
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 2000; i++) {
    g.fillStyle = r() > 0.5 ? 'rgba(85,48,24,0.032)' : 'rgba(255,228,202,0.038)';
    g.fillRect(r() * 512, r() * 512, 2, 2);
  }

  g.strokeStyle = '#1b120e';
  g.lineWidth = 6.5;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(132, 190);
  g.quadraticCurveTo(184, 172, 232, 187);
  g.stroke();
  g.beginPath();
  g.moveTo(280, 187);
  g.quadraticCurveTo(328, 172, 380, 190);
  g.stroke();

  for (const ex of [186, 326]) {
    g.fillStyle = '#f6f7f9';
    g.beginPath();
    g.ellipse(ex, 224, 34, 17, 0, 0, Math.PI * 2);
    g.fill();

    const ig = g.createRadialGradient(ex, 224, 2, ex, 224, 12);
    ig.addColorStop(0, '#2a1d14');
    ig.addColorStop(0.55, '#6b4f3a');
    ig.addColorStop(1, '#3a2a1e');
    g.fillStyle = ig;
    g.beginPath();
    g.arc(ex, 224, 11.5, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = '#070709';
    g.beginPath();
    g.arc(ex, 224, 5.2, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = 'rgba(255,255,255,0.94)';
    g.beginPath();
    g.arc(ex - 4, 220, 3.2, 0, Math.PI * 2);
    g.fill();

    g.strokeStyle = '#140e0b';
    g.lineWidth = 4.4;
    g.beginPath();
    g.ellipse(ex, 224, 34, 17, 0, Math.PI * 1.05, Math.PI * 1.95);
    g.stroke();
  }

  g.strokeStyle = 'rgba(110,64,38,0.62)';
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(256, 194);
  g.lineTo(248, 276);
  g.quadraticCurveTo(256, 290, 266, 276);
  g.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8;
  return tex;
}

function makeClothTexture(baseHex, weaveHex, seed, rx = 3, ry = 3) {
  const r = rng(seed);
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = baseHex;
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = weaveHex;
  g.lineWidth = 1;
  for (let y = 0; y < 256; y += 4) {
    g.globalAlpha = 0.16 + r() * 0.1;
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(256, y);
    g.stroke();
  }
  for (let x = 0; x < 256; x += 6) {
    g.globalAlpha = 0.08 + r() * 0.09;
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + 10, 256);
    g.stroke();
  }
  g.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  return tex;
}

/* ================= KIRMIZI KAPÜŞONLU / EŞOFMAN DOKULARI ================= */
function makeHoodieTexture(seed) {
  const r = rng(seed), c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const g = c.getContext('2d');

  // Kırmızı pamuklu polar / tech fleece baz tonu
  const baseGrad = g.createLinearGradient(0, 0, 512, 512);
  baseGrad.addColorStop(0, '#c81d25');
  baseGrad.addColorStop(0.55, '#ad141b');
  baseGrad.addColorStop(1, '#8c0e14');
  g.fillStyle = baseGrad;
  g.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 12000; i++) {
    g.fillStyle = r() > 0.5 ? 'rgba(40,4,7,0.11)' : 'rgba(255,140,145,0.08)';
    g.fillRect(r() * 512, r() * 512, 1.8, 1.8);
  }

  g.lineWidth = 1.1;
  for (let y = 0; y < 512; y += 4) {
    g.strokeStyle = 'rgba(35,3,6,0.11)';
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(512, y + (r() - 0.5) * 1.5);
    g.stroke();
  }

  // Kumaş kıvrım gölge ve ışık şeritleri
  for (let i = 0; i < 24; i++) {
    const x0 = r() * 512, y0 = r() * 512;
    const len = 70 + r() * 130, ang = (r() - 0.5) * 0.85;
    const cx = x0 + Math.cos(ang) * len * 0.5 + (r() - 0.5) * 20;
    const cy = y0 + Math.sin(ang) * len * 0.5 + (r() - 0.5) * 20;
    const x1 = x0 + Math.cos(ang) * len, y1 = y0 + Math.sin(ang) * len;

    g.strokeStyle = i % 2 === 0 ? 'rgba(30,2,5,0.14)' : 'rgba(255,120,125,0.09)';
    g.lineWidth = 5 + r() * 7;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x0, y0);
    g.quadraticCurveTo(cx, cy, x1, y1);
    g.stroke();
  }

  // İnce dikiş çizgileri
  g.strokeStyle = 'rgba(255,170,175,0.16)';
  g.lineWidth = 1.4;
  g.setLineDash([5, 4]);
  for (const sy of [36, 256, 476]) {
    g.beginPath(); g.moveTo(0, sy); g.lineTo(512, sy); g.stroke();
  }
  g.setLineDash([]);

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeJeansTexture(seed, kind) {
  const r = rng(seed), W = 512, H = 512, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');

  // Kırmızı eşofman / jogger kumaşı
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#c41b23');
  bg.addColorStop(0.55, '#a8131a');
  bg.addColorStop(1, '#8a0d13');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);

  for (let i = 0; i < 9000; i++) {
    g.fillStyle = r() > 0.5 ? 'rgba(35,3,6,0.11)' : 'rgba(255,140,145,0.08)';
    g.fillRect(r() * W, r() * H, 2, 2);
  }

  g.lineCap = 'round';
  for (let i = 0; i < 45; i++) {
    const x = r() * W;
    const y = (kind === 'thigh' ? 0.05 : 0.25) * H + r() * H * 0.65;
    const l = 24 + r() * 48;
    g.strokeStyle = i % 2 === 0 ? 'rgba(25,2,4,0.15)' : 'rgba(255,130,135,0.09)';
    g.lineWidth = 2 + r() * 3;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + (r() - 0.5) * 24, y + l * 0.5, x + (r() - 0.5) * 16, y + l);
    g.stroke();
  }

  // Siyah yan şerit/dikiş vurgusu (jogger detayı)
  g.fillStyle = 'rgba(14,16,20,0.82)';
  g.fillRect(10, 0, 12, H);
  g.fillRect(W - 22, 0, 12, H);

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ================= ŞİŞME YELEK & AYAKKABI DOKULARI ================= */
function makePufferTexture(seed) {
  const r = rng(seed), c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const g = c.getContext('2d');

  // Parlak siyah şişme yelek dokusu
  const grad = g.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#17191e');
  grad.addColorStop(0.5, '#0c0d10');
  grad.addColorStop(1, '#1c1f26');
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 512);

  // Yatay kapitone/bölme ışık ve gölge bantları
  const bands = 8;
  const bh = 512 / bands;
  for (let i = 0; i < bands; i++) {
    const y0 = i * bh;
    const bg = g.createLinearGradient(0, y0, 0, y0 + bh);
    bg.addColorStop(0, 'rgba(0,0,0,0.55)');
    bg.addColorStop(0.35, 'rgba(255,255,255,0.16)');
    bg.addColorStop(0.65, 'rgba(255,255,255,0.05)');
    bg.addColorStop(1, 'rgba(0,0,0,0.65)');
    g.fillStyle = bg;
    g.fillRect(0, y0, 512, bh);

    // Dikiş çizgisi
    g.strokeStyle = 'rgba(255,255,255,0.12)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, y0 + bh);
    g.lineTo(512, y0 + bh);
    g.stroke();
  }

  for (let i = 0; i < 4000; i++) {
    g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.06)';
    g.fillRect(r() * 512, r() * 512, 2, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeJordanShoeTexture(seed) {
  const r = rng(seed), c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');

  // Siyah nubuk + kırmızı ağ/panel vurguları
  g.fillStyle = '#121316';
  g.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 4500; i++) {
    g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.14)';
    g.fillRect(r() * 256, r() * 256, 2, 2);
  }

  // Kırmızı yan/orta panel
  g.fillStyle = '#c81d25';
  g.fillRect(0, 148, 256, 56);

  // Kırmızı ızgara çizgileri
  g.strokeStyle = '#121316';
  g.lineWidth = 2;
  for (let x = 8; x < 256; x += 16) {
    g.beginPath(); g.moveTo(x, 148); g.lineTo(x, 204); g.stroke();
  }
  for (let y = 156; y < 204; y += 14) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}