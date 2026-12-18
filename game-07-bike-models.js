'use strict';
/* game-07-bike-models.js — Motor modelleri, modlar, rig, model yükleme/katalog */
/* ================= MOTOR MODELİ & RIG v2 ================= */
const darkM = mat(0x23262c), metalM = mat(0x8a909a);
const CUSTOM = { enabled: true, urls: ['models/bike.glb', 'models/bikes.glb', 'models/bike.gltf'] };
const MDEF = { v: 1, rake: 24, steerGain: 1, forkTravel: .045, wheelAuto: true, name: 'Varsayılan Motor', none: false, auto: false, scale: 1, ox: 0, oy: 0, oz: 0, rot: 0, riderY: .06, riderZ: 0, wheelR: .34, power: 1, speed: 1, grip: 1, brake: 1, agility: 1, suspension: 1,
  front: 'wheel_front', rear: 'wheel_rear', paint: 'paint', steer: '', axis: 'auto', spinDir: 1 };
const M = Object.assign({}, MDEF);
try { Object.assign(M, JSON.parse(localStorage.getItem('mx_model'))); } catch (e) {}
const MODS = (() => { try { return JSON.parse(localStorage.getItem('mx_mods')) || {}; } catch (e) { return {}; } })();
const saveMods = () => { try { localStorage.setItem('mx_mods', JSON.stringify(MODS)); } catch (e) {} };
const MOD_DEF = { eng: 0, tire: 0, brk: 0, susp: 0, gear: 0 };
const MOD_PARTS = [
  { k: 'eng', label: 'Motor / egzoz', note: 'güç +%4 / kademe', vals: [0, 1, 2, 3], lv: ['Seri', 'Stage 1', 'Stage 2', 'Stage 3'] },
  { k: 'tire', label: 'Lastik', note: 'tutuş +%4 / kademe', vals: [0, 1, 2, 3], lv: ['Seri', 'Sport', 'Yarış', 'Slick'] },
  { k: 'brk', label: 'Fren', note: 'fren +%6 / kademe', vals: [0, 1, 2, 3], lv: ['Seri', 'Çelik örgü', 'Sport', 'Yarış'] },
  { k: 'susp', label: 'Süspansiyon', note: 'yatış tepkisi +%5 / kademe', vals: [0, 1, 2, 3], lv: ['Seri', 'Sport', 'Yarış', 'Pist'] },
  { k: 'gear', label: 'Son dişli', note: 'kısa = ivme, uzun = azami hız', vals: [-2, -1, 0, 1, 2], lv: ['Kısa 2', 'Kısa 1', 'Seri', 'Uzun 1', 'Uzun 2'] }
];
const modKey = () => cfg.bike || 'local';
const curMods = () => Object.assign({}, MOD_DEF, MODS[modKey()]);
function setBikeColor(c) { cfg.color = c; bike.color = c; bike.paints.forEach(p => p.color.set(c)); }
function applyModColor() { const md = MODS[modKey()]; if (md && md.color) setBikeColor(md.color); }
const saveM = () => { try { localStorage.setItem('mx_model', JSON.stringify(M)); } catch (e) {} };

const idb = {
  open: () => new Promise((res, rej) => { const r = indexedDB.open('mx_models', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }),
  async run(mode, fn) { const db = await this.open(); return new Promise((res, rej) => { const q = fn(db.transaction('f', mode).objectStore('f')); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); },
  get(k) { return this.run('readonly', s => s.get(k)); },
  set(k, v) { return this.run('readwrite', s => s.put(v, k)); },
  del(k) { return this.run('readwrite', s => s.delete(k)); }
};

let lastFiles = null, customModel = null, customFit = { s: 1, off: [0, 0, 0], rotY: 0 }, modelLabel = '';
const allBikes = () => [bike, ...[...remotes.values()].map(r => r.bike)];
const cloneModel = src => (THREE.SkeletonUtils && THREE.SkeletonUtils.clone) ? THREE.SkeletonUtils.clone(src) : src.clone(true);

const _AXV = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
const LOWER_RE = /fender|mud_?guard|(^|[_\-. ])mud($|[_\-. ])|disc|disk|rotor|caliper/i;
function rigHasMesh(o) { let r = false; o.traverse(x => { if (x.isMesh) r = true; }); return r; }
function rigIsDesc(a, z) { for (let p = a.parent; p; p = p.parent) if (p === z) return true; return false; }
function nameList(s) { return String(s || '').split(',').map(x => x.trim()).filter(Boolean); }
function findNode(root, name) {
  if (!name) return null;
  let o = root.getObjectByName(name); if (o) return o;
  const san = name.replace(/\s/g, '_').replace(/[\[\]\.:\/]/g, ''), low = name.toLowerCase(); let hit = null;
  root.traverse(x => { if (hit || !x.name) return; if (x.name === san || x.name.toLowerCase() === low || x.name.replace(/#\d+$/, '') === name) hit = x; });
  return hit;
}
function wheelParts(root, tire, other) {
  const out = []; if (!tire) return out;
  root.updateMatrixWorld(true);
  const tb = new THREE.Box3().setFromObject(tire); if (tb.isEmpty()) return out;
  const c = tb.getCenter(new THREE.Vector3()), s = tb.getSize(new THREE.Vector3()), D = Math.max(s.x, s.y, s.z);
  const thin = s.x <= s.y && s.x <= s.z ? 'x' : (s.y <= s.z ? 'y' : 'z'), pl = ['x', 'y', 'z'].filter(k => k !== thin);
  const NOT = /fender|mud|guard|cover|caliper|fork|chain|swing|shock|exhaust|plate|light|lamp|hose|cable|mirror/i;
  const visit = o => {
    if (o === tire || rigIsDesc(o, tire) || (other && (o === other || rigIsDesc(o, other)))) return;
    if (rigIsDesc(tire, o) || (other && rigIsDesc(other, o))) { o.children.forEach(visit); return; }
    if (!rigHasMesh(o)) return;
    const b = new THREE.Box3().setFromObject(o); if (b.isEmpty()) return;
    const bc = b.getCenter(new THREE.Vector3()), bs = b.getSize(new THREE.Vector3());
    const plane = Math.hypot(bc[pl[0]] - c[pl[0]], bc[pl[1]] - c[pl[1]]), along = Math.abs(bc[thin] - c[thin]);
    if (plane < .1 * D && along < .4 * D && Math.max(bs.x, bs.y, bs.z) <= 1.08 * D && !NOT.test(o.name || '')) { out.push(o); return; }
    o.children.forEach(visit);
  };
  root.children.forEach(visit);
  return out;
}
function buildRig(m, C, F) {
  const R = { fw: null, rw: null, steerG: null, lowerG: null, axis: null, report: { front: [], rear: [], steer: [], lower: [], warn: [] } };
  m.updateMatrixWorld(true);
  const uniq = a => [...new Set(a)], bxOf = o => new THREE.Box3().setFromObject(o);
  const noAnc = a => a.filter(o => o !== m && !a.some(q => q !== o && rigIsDesc(o, q)));
  let fN = uniq(nameList(C.front).map(n => findNode(m, n)).filter(Boolean));
  let rN = uniq(nameList(C.rear).map(n => findNode(m, n)).filter(Boolean)).filter(o => !fN.includes(o));
  if (!fN.length) R.report.warn.push('ön teker bulunamadı');
  if (!rN.length) R.report.warn.push('arka teker bulunamadı');
  const fT = fN[0], rT = rN[0];
  if (C.wheelAuto !== false) { if (fT) fN = fN.concat(wheelParts(m, fT, rT)); if (rT) rN = rN.concat(wheelParts(m, rT, fT)); }
  fN = noAnc(uniq(fN)); rN = noAnc(uniq(rN).filter(o => !fN.includes(o)));
  const cOf = o => { const bx = bxOf(o); return bx.isEmpty() ? null : m.worldToLocal(bx.getCenter(new THREE.Vector3())); };
  const fc0 = fT ? cOf(fT) : null, rc0 = rT ? cOf(rT) : null;
  const legacy = !(C.v >= 2);
  const thinAx = o => { const s = bxOf(o).getSize(new THREE.Vector3()); return s.x <= s.y && s.x <= s.z ? 'x' : (s.y <= s.z ? 'y' : 'z'); };
  const lat = new THREE.Vector3(Math.cos(F.rotY), 0, Math.sin(F.rotY));
  const mk = (nodes, c, tag, list, tire) => {
    if (!nodes.length || !c) return null;
    const ax = _AXV[C.axis] || (legacy ? _AXV[thinAx(tire)] : lat);
    const g = new THREE.Group(); g.name = tag; g.position.copy(c); m.add(g); m.updateMatrixWorld(true);
    nodes.forEach(o => { g.attach(o); list.push(o.name); });
    g.userData.axisV = ax.clone(); g.userData.ang = 0; return g;
  };
  R.fw = mk(fN, fc0, '__wheel_f', R.report.front, fT); R.rw = mk(rN, rc0, '__wheel_r', R.report.rear, rT);
  if (!R.fw) return R;
  const wheelSet = new Set([...fN, ...rN]);
  let listed = uniq(nameList(C.steer).map(n => findNode(m, n)).filter(o => o && o !== m && o !== R.fw && o !== R.rw && !wheelSet.has(o)));
  let parts = [];
  if (fc0 && rc0) {
    const dx = fc0.x - rc0.x, dz = fc0.z - rc0.z, Lwb = Math.hypot(dx, dz) || 1, fx = dx / Lwb, fz = dz / Lwb;
    const tOf = (x, z) => ((x - rc0.x) * fx + (z - rc0.z) * fz) / Lwb;
    const spanT = o => { const bx = bxOf(o); let t0 = 9, t1 = -9; for (const x of [bx.min.x, bx.max.x]) for (const z of [bx.min.z, bx.max.z]) { const q = tOf(x, z); t0 = Math.min(t0, q); t1 = Math.max(t1, q); } return [t0, t1]; };
    const expand = (o, d) => {
      if (o === m || !rigHasMesh(o)) return [];
      if (bxOf(o).isEmpty()) return [];
      const [t0, t1] = spanT(o), kids = o.children.filter(rigHasMesh);
      if (!o.isMesh && kids.length && d < 6 && (t0 < .42 || t1 - t0 > .62)) { if (!d) R.report.warn.push('"' + o.name + '" tüm motoru kapsıyor, çocuklarına bölündü'); const r = []; kids.forEach(k => r.push(...expand(k, d + 1))); return r; }
      if (d > 0 && (t0 < .42 || t1 - t0 > .62)) return [];
      return [o];
    };
    listed.forEach(o => parts.push(...expand(o, 0)));
  } else parts = listed;
  parts = noAnc(uniq(parts)).filter(o => !wheelSet.has(o));
  parts.forEach(o => o.traverse(x => { if (x.isSkinnedMesh && !R.report.skin) { R.report.skin = 1; R.report.warn.push('iskeletli (skinned) mesh: gidon dönmeyebilir'); } }));
  const sg = new THREE.Group(); sg.name = '__steer'; sg.position.copy(fc0); m.add(sg); m.updateMatrixWorld(true);
  const lg = new THREE.Group(); lg.name = '__fork_lower'; sg.add(lg); m.updateMatrixWorld(true);
  parts.forEach(o => { const low = LOWER_RE.test(o.name || ''); (low ? lg : sg).attach(o); R.report.steer.push(o.name); if (low) R.report.lower.push(o.name); });
  lg.attach(R.fw);
  if (!parts.length) R.report.warn.push('gidon / ön takım parçası yok: sadece ön teker döner');
  const rake = (isFinite(C.rake) ? C.rake : 24) * Math.PI / 180;
  R.axis = new THREE.Vector3(0, Math.cos(rake), -Math.sin(rake)).applyAxisAngle(_Y, -F.rotY).normalize();
  R.steerG = sg; R.lowerG = lg;
  return R;
}

const _Y = new THREE.Vector3(0, 1, 0);
function computeFit(scene, C) {
  const rot = (C.rot || 0) * Math.PI / 180 + (cfg.flip ? Math.PI : 0);
  if (!C.auto) return { s: C.scale, off: [0, 0, 0], rotY: rot };
  scene.updateMatrixWorld(true);
  const fN = findNode(scene, nameList(C.front)[0]), rN = C.rear && C.rear !== C.front ? findNode(scene, nameList(C.rear)[0]) : null;
  if (fN && rN && C.orient !== false) {
    const bf = new THREE.Box3().setFromObject(fN), br = new THREE.Box3().setFromObject(rN);
    if (!bf.isEmpty() && !br.isEmpty()) {
      const cf = bf.getCenter(new THREE.Vector3()), cr = br.getCenter(new THREE.Vector3()), dx = cf.x - cr.x, dz = cf.z - cr.z, L = Math.hypot(dx, dz);
      if (L > 1e-4) {
        const rotY = -Math.atan2(dx, dz) + rot, sc = 1.35 / L * C.scale, crr = cr.clone().applyAxisAngle(_Y, rotY), bot = Math.min(bf.min.y, br.min.y);
        return { s: sc, rotY, off: [-crr.x * sc, -.35 - bot * sc, -crr.z * sc], wr: Math.max(bf.getSize(new THREE.Vector3()).y, br.getSize(new THREE.Vector3()).y) / 2 * sc };
      }
    }
  }
  let box = new THREE.Box3().setFromObject(scene), sz = box.getSize(new THREE.Vector3());
  const rotY = rot + (sz.x > sz.z ? Math.PI / 2 : 0), par = scene.parent;
  const tmp = new THREE.Group(); tmp.rotation.y = rotY; tmp.add(scene); tmp.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(tmp); sz = box.getSize(new THREE.Vector3()); tmp.remove(scene); if (par) par.add(scene);
  const sc = 2.1 / Math.max(sz.z, 1e-4) * C.scale;
  return { s: sc, rotY, off: [-(box.min.x + box.max.x) / 2 * sc, -.35 - box.min.y * sc, -.45 - box.min.z * sc] };
}
function fitCustom() { customFit = computeFit(customModel, M); }
function findGrips(b) {
  b.root.updateMatrixWorld(true);
  const g = b.steerG, inv = new THREE.Matrix4().copy(b.pivot.matrixWorld).invert(), mm = new THREE.Matrix4(), P = new THREE.Vector3(), named = [], all = [];
  g.traverse(o => { if (!o.isMesh || o.isSkinnedMesh || !o.geometry.attributes.position) return; const nm = (o.name || '') + ' ' + (o.parent ? o.parent.name : ''); (/grip|handle|guid|manopla/i.test(nm) ? named : all).push(o); });
  const take = list => { const pts = []; list.forEach(o => { const pa = o.geometry.attributes.position, st = Math.max(1, Math.floor(pa.count / 2000)); mm.multiplyMatrices(inv, o.matrixWorld); for (let i = 0; i < pa.count; i += st) { P.fromBufferAttribute(pa, i).applyMatrix4(mm); pts.push(P.x, P.y, P.z); } }); return pts; };
  let pts = named.length ? take(named) : take(all);
  if (!named.length) { let mn = 1e9, mxy = -1e9; for (let i = 1; i < pts.length; i += 3) { mn = Math.min(mn, pts[i]); mxy = Math.max(mxy, pts[i]); } const lim = mn + .62 * (mxy - mn), f = []; for (let i = 0; i < pts.length; i += 3) if (pts[i + 1] > lim) f.push(pts[i], pts[i + 1], pts[i + 2]); pts = f; }
  const side = s => { let mx = 0; for (let i = 0; i < pts.length; i += 3) if (Math.sign(pts[i]) === s) mx = Math.max(mx, Math.abs(pts[i])); if (mx < .12) return null; let sy = 0, sz = 0, n = 0; for (let i = 0; i < pts.length; i += 3) if (Math.sign(pts[i]) === s && Math.abs(pts[i]) > .82 * mx) { sy += pts[i + 1]; sz += pts[i + 2]; n++; } if (!n) return null; return new THREE.Vector3(s * mx * .86, sy / n, sz / n); };
  const pr = side(-1), pl = side(1); if (!pr || !pl) return null;
  return [pr, pl].map(v => { v.applyMatrix4(b.pivot.matrixWorld); const o = new THREE.Object3D(); o.position.copy(g.worldToLocal(v)); g.add(o); return o; });
}
function detachCustom(b) {
  if (!b.custom) return;
  b.pivot.remove(b.custom); b.custom = null; b.steerG = null; b.lowerG = null; b.rigReport = null; b.fc = 0; b.fcV = 0; b.grips = b.pGrips;
  b.paints = b.paints.filter(p => !b.customPaints.includes(p)); b.customPaints = [];
  b.procedural.forEach(o => { o.visible = true; });
  b.fw = b.pfw; b.rw = b.prw; b.riderY = 0; b.riderZ = 0; b.wheelR = .34; b.spinDir = 1;
  if (!b.fallen && !b.onFoot) b.rider.position.set(0, 0, 0);
}
function reloadCustomFit() {
  applyEF();
  if (!customModel) return; fitCustom();
  allBikes().forEach(b => { detachCustom(b); attachCustom(b); });
  if (window.onRigChanged) window.onRigChanged(bike.rigReport);
}
function useBuiltinBike() { customModel = null; detachCustom(bike); }

function srcFor(b) {
  if (b.isLocal) return customModel ? { scene: customModel, cfg: M, fit: customFit } : null;
  const e = b.mid && modelCache.get(b.mid); return e && e.ready ? e : null;
}
function attachCustom(b) {
  const S = srcFor(b); if (!S || b.custom || S.cfg.none) return;
  const m = cloneModel(S.scene), F = S.fit, C = S.cfg;
  const pl = String(C.paint || '').toLowerCase().split(',').map(s => s.trim()).filter(Boolean);
  b.customPaints = [];
  m.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = true; if (o.isSkinnedMesh) o.frustumCulled = false;
    const fix = mt => {
      if (!mt || !mt.clone) return mt;
      const c = mt.clone(); if (c.metalness !== undefined) c.metalness = Math.min(c.metalness, .4); if (c.isMeshStandardMaterial && ENV) { c.envMap = ENV; c.envMapIntensity = .55; }
      const n = (c.name || '').toLowerCase();
      if (c.color && pl.some(p => n === p || n.includes(p))) { c.color.set(b.color); b.paints.push(c); b.customPaints.push(c); }
      return c;
    };
    o.material = Array.isArray(o.material) ? o.material.map(fix) : fix(o.material);
  });
  const rig = buildRig(m, C, F), fw = rig.fw, rw = rig.rw;
  b.steerG = rig.steerG; b.steerAx = rig.axis; b.lowerG = rig.lowerG; b.forkAx = rig.axis; b.fitS = F.s || 1;
  b.fc = 0; b.fcV = 0; b._pv = null; b.rigReport = rig.report;
  b.steerGain = isFinite(C.steerGain) ? C.steerGain : 1; b.forkTravel = (isFinite(C.forkTravel) ? C.forkTravel : .045) * (isFinite(C.suspension) ? C.suspension : 1);
  m.scale.setScalar(F.s); m.position.set(F.off[0] + C.ox, F.off[1] + C.oy, F.off[2] + C.oz); m.rotation.y = F.rotY;
  b.procedural.forEach(o => { o.visible = false; });
  b.pivot.add(m); b.custom = m; b.fw = fw || b.pfw; b.rw = rw || b.prw;
  b.grips = b.pGrips; if (b.steerG) { try { const gr = findGrips(b); if (gr) b.grips = gr; } catch (e) {} }
  b.riderY = C.riderY; b.riderZ = C.riderZ; b.wheelR = (C.auto && F.wr > .08 && F.wr < 1) ? F.wr : C.wheelR; b.spinDir = C.spinDir || 1;
  if (!b.fallen && !b.onFoot) b.rider.position.set(0, b.riderY, b.riderZ);
}

let _draco = null;
function makeLoader(mgr) {
  const l = new THREE.GLTFLoader(mgr);
  if (THREE.DRACOLoader) { if (!_draco) { _draco = new THREE.DRACOLoader(); _draco.setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/libs/draco/gltf/'); } l.setDRACOLoader(_draco); }
  if (window.MeshoptDecoder && l.setMeshoptDecoder) l.setMeshoptDecoder(window.MeshoptDecoder);
  return l;
}
function normalizeNames(root) {
  const seen = new Set(); let k = 0;
  root.traverse(o => { k++; if (o === root) return; let n = o.name || ''; if (!n || seen.has(n)) { n = (n || 'part') + '#' + k; o.name = n; } seen.add(n); });
}
const hasMesh = o => { let r = false; o.traverse(x => { if (x.isMesh) r = true; }); return r; };
const isDescOf = (a, z) => { for (let p = a.parent; p; p = p.parent) if (p === z) return true; return false; };
function guessWheels(root) {
  const all = []; root.traverse(o => { if (o.name && /wheel|tire|tyre|teker|lastik|jant|rim/i.test(o.name)) all.push(o.name); });
  return {
    front: all.find(n => /front|(^|[_\-. ])f($|[_\-. \d])|ön|fwd/i.test(n)) || '',
    rear: all.find(n => /rear|back|(^|[_\-. ])r($|[_\-. \d])|arka|rwd/i.test(n)) || ''
  };
}
function guessPaint(root) {
  const mats = [], area = new Map();
  root.traverse(o => { if (!o.isMesh) return; const b = new THREE.Box3().setFromObject(o), z = b.getSize(new THREE.Vector3()), a = z.x * z.y + z.y * z.z + z.x * z.z;
    [].concat(o.material).forEach(x => { if (x && x.name && !mats.includes(x.name)) mats.push(x.name); if (x) area.set(x, (area.get(x) || 0) + a); }); });
  const byName = mats.find(n => /paint|body|boya|gövde|govde|fairing|tank|plastic|bodywork|shell|color|colour/i.test(n));
  if (byName) return byName;
  let best = '', ba = 0; area.forEach((a, x) => { if (x.name && !/tire|tyre|rubber|lastik|glass|cam|chrome|metal|steel|chain|disc|disk|light|lens|mirror|black|siyah|seat|sele/i.test(x.name) && a > ba) { ba = a; best = x.name; } });
  return best;
}
function analyzeModel(root) {
  root.updateMatrixWorld(true);
  const V = () => new THREE.Vector3(), box = o => new THREE.Box3().setFromObject(o);
  const out = { front: '', rear: '', paint: guessPaint(root), steer: '' };
  const whole = box(root), W = whole.getSize(V()), long = Math.max(W.x, W.z);
  const nm = guessWheels(root);
  let fN = nm.front && root.getObjectByName(nm.front), rN = nm.rear && root.getObjectByName(nm.rear);
  if (fN && rN && fN === rN) fN = rN = null;
  if (!(fN && rN) && long > 0) {
    const cand = [];
    const visit = o => {
      if (o !== root && hasMesh(o)) {
        const b = box(o); if (!b.isEmpty()) {
          const s = b.getSize(V()), d = [s.x, s.y, s.z].sort((p, q) => q - p), thin = s.x === d[2] ? 'x' : s.y === d[2] ? 'y' : 'z';
          if (thin !== 'y' && d[1] > .8 * d[0] && d[2] < .75 * d[0] && d[0] > .18 * long && d[0] < .5 * long && b.min.y - whole.min.y < .15 * W.y) { cand.push({ o, b, diam: d[0], wid: d[2], c: b.getCenter(V()) }); return; }
        }
      }
      o.children.forEach(visit);
    };
    visit(root);
    cand.sort((a, b) => b.diam - a.diam);
    if (cand.length >= 2) {
      const a = cand[0], c2 = cand.find(x => x !== a && Math.hypot(x.c.x - a.c.x, x.c.z - a.c.z) > .45 * long);
      if (c2) {
        const longAxis = W.x > W.z ? 'x' : 'z';
        let fr = a, re = c2; if (Math.abs(c2.wid - a.wid) > .12 * a.diam) { if (a.wid > c2.wid) { fr = c2; re = a; } } else if (re.c[longAxis] > fr.c[longAxis]) { fr = c2; re = a; }
        fN = fr.o; rN = re.o; out.front = fN.name; out.rear = rN.name;
      }
    }
  } else if (fN && rN) { out.front = fN.name; out.rear = rN.name; }
  const skipW = new Set();
  if (fN && rN) {
    const fp = [fN].concat(wheelParts(root, fN, rN)), rp = [rN].concat(wheelParts(root, rN, fN));
    fp.concat(rp).forEach(o => skipW.add(o)); out.front = fp.map(o => o.name).join(','); out.rear = rp.map(o => o.name).join(',');
  }
  const names = new Set();
  const NAMEHIT = /handle|gidon|steer|fork|masa|maşa|headlight|head_?light|mirror|ayna|dash|speedo|gauge|cluster|front.?fender|front.?mud|front.?guard|grip|lever|brake_?f/i, NOHIT = /rear|back|arka|seat|sele|tank|depo|exhaust|egzoz|engine|chain|zincir|swing|shock/i;
  if (fN && rN) {
    const bf = box(fN), br = box(rN), cf = bf.getCenter(V()), cr = br.getCenter(V()), dx = cf.x - cr.x, dz = cf.z - cr.z, L2 = dx * dx + dz * dz, bot = Math.min(bf.min.y, br.min.y);
    const tOf = (x, z) => ((x - cr.x) * dx + (z - cr.z) * dz) / L2;
    const visit = o => {
      if (skipW.has(o)) return;
      if (isDescOf(fN, o) || isDescOf(rN, o)) { o.children.forEach(visit); return; }
      if (!hasMesh(o)) return;
      const b = box(o); if (b.isEmpty()) return;
      const c = b.getCenter(V()), t = tOf(c.x, c.z); let t0 = 9, t1 = -9;
      for (const x of [b.min.x, b.max.x]) for (const z of [b.min.z, b.max.z]) { const q = tOf(x, z); t0 = Math.min(t0, q); t1 = Math.max(t1, q); }
      const Lw = Math.sqrt(L2), rk = .42, rx = t * Lw - Lw, ry = c.y - cf.y, ldist = Math.abs(rx * Math.cos(rk) + ry * Math.sin(rk)), above = -rx * Math.sin(rk) + ry * Math.cos(rk);
      const hit = (t >= .8 && t1 - t0 < .45 && c.y > bot + .1 * W.y) || (NAMEHIT.test(o.name) && t > .5 && t1 - t0 < .6) || (ldist < .1 * Lw && above > .05 * Lw && t1 - t0 < .5 && c.y > bot + .1 * W.y);
      if (hit && !(NOHIT.test(o.name) && !NAMEHIT.test(o.name))) { names.add(o.name); return; }
      o.children.forEach(visit);
    };
    root.children.forEach(visit);
  } else root.traverse(o => { if (o !== root && hasMesh(o) && NAMEHIT.test(o.name) && !NOHIT.test(o.name)) names.add(o.name); });
  let st = ''; for (const n of names) { if ((st + ',' + n).length > 380) break; st += (st ? ',' : '') + n; }
  out.steer = st; out.v = 2; out.spinDir = 1; out.axis = 'auto';
  return out;
}
function modelStats() {
  if (!customModel) return null;
  const nodes = new Set(), mats = new Set(); let tri = 0;
  customModel.traverse(o => {
    if (o.name) nodes.add(o.name);
    if (o.isMesh) {
      if (o.geometry) tri += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
      [].concat(o.material).forEach(x => { if (x && x.name) mats.add(x.name); });
    }
  });
  const sz = new THREE.Box3().setFromObject(customModel).getSize(new THREE.Vector3());
  return { nodes: [...nodes].slice(0, 400), mats: [...mats], tri, sz };
}
function setModel(scene, label, fresh) {
  normalizeNames(scene); customModel = scene; modelLabel = label; applyModColor();
  if (fresh) {
    Object.assign(M, MDEF, { name: label.replace(/\.(glb|gltf)$/i, '').slice(0, 40), auto: true, none: false }, analyzeModel(scene));
    saveM();
  }
  reloadCustomFit();
  if (window.onModelChanged) window.onModelChanged();
}
function loadFiles(files, opt = {}) {
  return new Promise((resolve, reject) => {
    if (!THREE.GLTFLoader) return reject(new Error('GLTFLoader yüklenemedi (internet bağlantısını kontrol et)'));
    const main = files.find(f => /\.(glb|gltf)$/i.test(f.name));
    if (!main) return reject(new Error('.glb veya .gltf dosyası seçilmedi'));
    const urls = new Map(files.map(f => [f.name.toLowerCase(), URL.createObjectURL(f)]));
    const done = () => urls.forEach(u => URL.revokeObjectURL(u));
    const mgr = new THREE.LoadingManager();
    mgr.setURLModifier(u => {
      if (/^data:/.test(u)) return u;
      let n = u.split('?')[0].split('#')[0].split('/').pop(); try { n = decodeURIComponent(n); } catch (e) {}
      return urls.get(n.toLowerCase()) || u;
    });
    makeLoader(mgr).load(urls.get(main.name.toLowerCase()), g => {
      done(); lastFiles = files; if (opt.fresh) { cfg.bike = ''; saveCfg(); } setModel(g.scene, main.name, !!opt.fresh); renderBikeList();
      if (opt.persist) idb.set('bike', { files }).catch(() => toast('Model kaydedilemedi (tarayıcı depolaması kapalı olabilir)'));
      resolve(main.name);
    }, undefined, err => { done(); reject(err instanceof Error ? err : new Error('dosya okunamadı veya bozuk')); });
  });
}
function loadCustom(urls) {
  if (!CUSTOM.enabled || !urls.length) return;
  if (!THREE.GLTFLoader) { toast('GLTFLoader yüklenemedi (internet bağlantısını kontrol et)'); return; }
  makeLoader().load(urls[0], g => { setModel(g.scene, urls[0].split('/').pop(), false); toast('Motor yüklendi: ' + urls[0]); },
    undefined, err => { if (urls.length > 1) loadCustom(urls.slice(1)); else console.info('models/ klasöründe model yok, dahili motor kullanılıyor'); });
}

let catalog = []; const modelCache = new Map();
async function loadCatalog() {
  try { const r = await fetch('models/list.php', { cache: 'no-store' }); if (!r.ok) throw 0; const j = await r.json(); catalog = Array.isArray(j) ? j : []; } catch (e) { catalog = []; }
  renderBikeList(); return catalog;
}
let catalogPromise = loadCatalog();
function getModel(id) {
  let e = modelCache.get(id); if (e) return e.p;
  const ent = catalog.find(c => c.id === id); if (!ent) return Promise.reject(new Error('katalogda yok'));
  e = { ready: false };
  e.p = new Promise((res, rej) => makeLoader().load('models/' + encodeURIComponent(id) + '?v=' + ent.mtime, g => {
    normalizeNames(g.scene); const C = Object.assign({}, MDEF, { name: ent.name, auto: true }, analyzeModel(g.scene), ent.cfg || {}); C.none = false;
    Object.assign(e, { ready: true, scene: g.scene, cfg: C }); e.fit = computeFit(g.scene, C); res(e);
  }, undefined, err => { modelCache.delete(id); rej(err); }));
  modelCache.set(id, e); return e.p;
}
async function selectModel(id) {
  if (!id) { useBuiltinBike(); Object.assign(M, MDEF, { none: true, name: 'Dahili Motor', riderY: 0 }); cfg.bike = ''; saveCfg(); saveM(); applyModColor(); applyEF(); renderBikeList(); if (window.onModelChanged) window.onModelChanged(); return; }
  try {
    const e = await getModel(id);
    Object.assign(M, MDEF, e.cfg, { none: false }); customModel = e.scene; modelLabel = id; cfg.bike = id; saveCfg(); saveM(); applyModColor();
    reloadCustomFit(); renderBikeList(); if (window.onModelChanged) window.onModelChanged();
  } catch (err) { console.warn(err); toast('Motor yüklenemedi: ' + id); }
}
function ensureRemoteModel(b) { if (b.mid) catalogPromise.then(() => getModel(b.mid)).then(() => attachCustom(b)).catch(() => {}); }
function renderBikeList() {
  for (const id of ['bike-list', 'a-lib']) {
    const box = document.getElementById(id); if (!box) continue; box.replaceChildren();
    const add = (bid, name) => { const b = el('button', 'btn-s' + ((cfg.bike || '') === bid ? ' sel' : ''), name); b.onclick = () => selectModel(bid); box.append(b); };
    add('', 'Dahili motor'); catalog.forEach(c => add(c.id, c.name));
  }
}
async function initModel() {
  applyEF();
  await catalogPromise;
  if (cfg.bike && catalog.some(c => c.id === cfg.bike)) return selectModel(cfg.bike);
  if (M.none) return;
  let saved = null; try { saved = await idb.get('bike'); } catch (e) {}
  if (saved && saved.files && saved.files.length) { try { await loadFiles(saved.files, {}); return; } catch (e) { console.warn('Kayıtlı model açılamadı', e); } }
  if (catalog.length) return selectModel(catalog.some(c => c.id === 'bike.glb') ? 'bike.glb' : catalog[0].id);
  loadCustom(CUSTOM.urls);
}
