'use strict';
/* game-11-smoke.js — Duman efekti */
/* ================= DUMAN ================= */
const smoke = []; let smokeI = 0;
{
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 30);
  gr.addColorStop(0, 'rgba(235,235,235,.9)'); gr.addColorStop(1, 'rgba(235,235,235,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  for (let i = 0; i < 48; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false }));
    s.visible = false; s.userData = { age: 9, vy: 0 }; scene.add(s); smoke.push(s);
  }
}
function emitSmoke(x, y, z) {
  const s = smoke[smokeI++ % smoke.length];
  s.position.set(x + (Math.random() - .5) * .4, y + .2, z + (Math.random() - .5) * .4);
  s.userData = { age: 0, vy: .6 + Math.random() * .5 }; s.visible = true; s.scale.set(.6, .6, 1);
}
function updateSmoke(dt) {
  for (const s of smoke) {
    if (!s.visible) continue; const u = s.userData; u.age += dt;
    if (u.age > 1.1) { s.visible = false; continue; }
    const k = u.age / 1.1; s.position.y += u.vy * dt; s.scale.setScalar(.6 + k * 2.6); s.material.opacity = .55 * (1 - k);
  }
}
function maybeSmoke(o, st, dt, burn) {
  o.smT = (o.smT || 0) - dt; if (o.smT > 0 || !burn || st.f || st.y > .5) return;
  o.smT = .045; emitSmoke(st.x - Math.sin(st.h) * .1, st.y, st.z - Math.cos(st.h) * .1);
}
