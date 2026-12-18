'use strict';
/* game-04-environment.js — Ortam haritası, stdM, kask geometri yardımcıları */
/* ================= ORTAM HARİTASI + SÜRÜCÜ KÜTÜPHANESİ ================= */
let ENV = null;
try {
  const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(), eg = new THREE.SphereGeometry(40, 32, 16), ec = [], ep = eg.attributes.position;
  const sky = new THREE.Color(.42, .58, .85), hor = new THREE.Color(.95, .96, 1), gnd = new THREE.Color(.13, .14, .16), gh = new THREE.Color(.5, .47, .43), tc = new THREE.Color();
  for (let i = 0; i < ep.count; i++) { const y = ep.getY(i) / 40; if (y > 0) tc.copy(hor).lerp(sky, Math.pow(y, .6)); else tc.copy(gh).lerp(gnd, Math.pow(-y, .5)); ec.push(tc.r, tc.g, tc.b); }
  eg.setAttribute('color', new THREE.Float32BufferAttribute(ec, 3));
  es.add(new THREE.Mesh(eg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const sbox = (w, h, x, y, z, k, col) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); es.add(m); };
  sbox(20, 7, 0, 24, 12, 5, '#ffffff'); sbox(5, 15, -27, 9, 7, 3.5, '#fff0d8'); sbox(5, 15, 27, 9, -5, 2.6, '#cfe4ff'); sbox(34, 3, 0, 4, -29, 2.2, '#ffffff');
  ENV = pm.fromScene(es, .03).texture; pm.dispose();
} catch (e) { ENV = null; }
const stdM = (c, r = .6, m = 0, ei = .6) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, envMap: ENV, envMapIntensity: ei });

function capsuleGeo(rT, rB, len, seg = 16) {
  const pts = [], n = 6, V = THREE.Vector2;
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; pts.push(new V(Math.max(.0005, rB * Math.sin(a)), -len / 2 - rB * Math.cos(a))); }
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; pts.push(new V(Math.max(.0005, rT * Math.cos(a)), len / 2 + rT * Math.sin(a))); }
  return new THREE.LatheGeometry(pts, seg);
}

function helmetPt(x, y, z, e) {
  const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; const k = 1 + e;
  let px = x * .158 * k, py = y * .178 * k, pz = z * .215 * k;
  if (py < 0 && pz > 0) { const t = clamp(-py / .178, 0, 1), f = Math.min(1, pz / .215), s = t * t * (3 - 2 * t) * f; pz += .05 * s; py -= .014 * s; px *= 1 - .12 * s; }
  if (py < -.1) { const t = clamp((-py - .1) / .078, 0, 1); px *= 1 - .2 * t; if (pz < 0) pz *= 1 - .18 * t; }
  if (py < -.15) py = -.15 + (py + .15) * .5;
  return [px, py, pz];
}
const helmetDir = (th, ph) => [-Math.cos(ph) * Math.sin(th), Math.cos(th), Math.sin(ph) * Math.sin(th)];
function helmetPart(phS, phL, thS, thL, e, m) {
  const g = new THREE.SphereGeometry(1, 44, 30, phS, phL, thS, thL), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const r = helmetPt(p.getX(i), p.getY(i), p.getZ(i), e); p.setXYZ(i, r[0], r[1], r[2]); }
  g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.castShadow = true; return o;
}
