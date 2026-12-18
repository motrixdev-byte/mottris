'use strict';
/* game-09-emotes-pose.js — Teker üstü hareketler, armIK3, poseRider */
/* ================= TEKER ÜSTÜ HAREKETLERİ (2: Mão no Chão, 3: Grau de Pé / Surfando, 4: Raspando o Cotovelo) ================= */
const EMOTES = { 1: 'Orta parmak', 2: 'Mão no Chão (El Yere Değdirme)', 3: 'Grau de Pé / Surfando', 4: 'Raspando o Cotovelo (Dirsek Sürtme)', 5: 'Zafer' };
const EMOTE_DUR = { 1: 1.6, 2: 999999, 3: 999999, 4: 999999, 5: 1.8 };
const WHEELIE_EMOTES = new Set([2, 3, 4]);
const isWheelieActive = (st) => !!(st && !st.air && !st.f && (st.w || 0) > 0.05);

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _q1 = new THREE.Quaternion(), _DOWN = new THREE.Vector3(0, -1, 0), _T0 = new THREE.Vector3(), _T1 = new THREE.Vector3(), _P = new THREE.Vector3();

function armIK3(sh, el, S, T, pole) {
  const L1 = .32, L2 = .35;
  _a.subVectors(T, S); const len = _a.length(), D = clamp(len, .14, L1 + L2 - .004); _a.multiplyScalar(1 / (len || 1));
  const g1 = Math.acos(clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1));
  _b.copy(pole); _b.addScaledVector(_a, -_b.dot(_a)); if (_b.lengthSq() < 1e-6) _b.set(0, -1, 0); _b.normalize();
  _c.copy(_a).multiplyScalar(Math.cos(g1)).addScaledVector(_b, Math.sin(g1));
  _d.copy(_a).multiplyScalar(D).addScaledVector(_c, -L1).multiplyScalar(1 / L2);
  sh.quaternion.setFromUnitVectors(_DOWN, _c);
  _q1.copy(sh.quaternion).invert(); _d.applyQuaternion(_q1).normalize();
  el.quaternion.setFromUnitVectors(_DOWN, _d);
}

function poseRider(b, id, t, st) {
  if (b.onFoot) { poseWalker(b, id, t, st); return; }
  b.legs.forEach(l => { if (l.foot) l.foot.rotation.x = 0; }); b.torso.rotation.y = 0; b.head.rotation.y = 0;
  const sm = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  let ar = -.95, arz = 0, al = -.95, alz = 0, er = -.4, el = -.4, erz = 0, elz = 0, fin = false;
  const lr = { x: -1.36, z: 0, s: 2.1 }, ll = { x: -1.36, z: 0, s: 2.1 };
  let dy = 0, dz = 0, drx = 0, drz = 0, tor = .5, torZ = 0, emTor = false;
  let useCustomArms = false;

  const wVal = st ? (st.w || 0) : 0.45;
  const wheelieK = clamp((wVal - 0.05) / 0.35, 0, 1);
  const entryF = sm(t / 0.28);

  if (id === 1) {
    const f = sm(t / .25) * sm((1.6 - t) / .25);
    ar = lerp(-.95, -2.3, f) + Math.sin(t * 18) * .07 * f; er = lerp(-.4, -.25, f); arz = -.2 * f; fin = f > .2;
    b.finger.rotation.x = -Math.PI - (ar + er);
  } else if (id === 2) {
    // 2: Mão no Chão (El Yere Değdirme) — teker üstündeyken sağ/yan el asfalta/yere uzanır, teker inene kadar sürer
    const f = entryF * lerp(0.45, 1.0, wheelieK);
    const pulse = Math.sin(t * 7.5) * 0.04 * f;
    dy = -0.14 * f + pulse;
    dz = -0.05 * f;
    drz = 0.24 * f;
    tor = lerp(0.5, 1.08, f);
    torZ = 0.22 * f;
    emTor = true;
    useCustomArms = true;

    lr.x = lerp(-1.36, -1.12, f); lr.s = lerp(2.1, 1.72, f); lr.z = -0.22 * f;
    ll.x = lerp(-1.36, -1.24, f); ll.s = lerp(2.1, 1.88, f); ll.z = 0.14 * f;

    // Sağ kol aşağı ve dışa/yere uzanır, sol kol denge/gidon pozisyonunda kalır
    b.arms[0].sh.rotation.set(lerp(-0.95, 0.32, f) + pulse, 0, lerp(0, -0.78, f));
    b.arms[0].el.rotation.set(lerp(-0.4, -0.12, f), 0, lerp(0, -0.22, f));
    b.arms[1].sh.rotation.set(lerp(-0.95, -1.28, f), 0, lerp(0, 0.42, f));
    b.arms[1].el.rotation.set(lerp(-0.4, -0.68, f), 0, lerp(0, 0.15, f));
  } else if (id === 3) {
    // 3: Grau de Pé / Surfando — sele/motor üzerinde ayakta sörf duruşu, kollar dengede açık, teker inene kadar sürer
    const f = entryF * lerp(0.5, 1.0, wheelieK);
    const surfWave = Math.sin(t * 4.2);
    dy = 0.34 * f + surfWave * 0.02 * f;
    dz = -0.06 * f;
    drz = surfWave * 0.05 * f;
    tor = lerp(0.5, 0.14, f);
    torZ = -surfWave * 0.08 * f;
    emTor = true;
    useCustomArms = true;

    // Ayakta sörf / grau de pé bacakları
    lr.x = lerp(-1.36, -0.34, f); lr.s = lerp(2.1, 0.56, f); lr.z = lerp(0, -0.24, f);
    ll.x = lerp(-1.36, -0.58, f); ll.s = lerp(2.1, 0.78, f); ll.z = lerp(0, 0.24, f);

    // Kollar iki yana dengeli açık
    b.arms[0].sh.rotation.set(lerp(-0.95, -0.45, f), 0, lerp(0, -1.18, f) + surfWave * 0.08 * f);
    b.arms[0].el.rotation.set(lerp(-0.4, -0.52, f), 0, lerp(0, -0.2, f));
    b.arms[1].sh.rotation.set(lerp(-0.95, -0.45, f), 0, lerp(0, 1.18, f) - surfWave * 0.08 * f);
    b.arms[1].el.rotation.set(lerp(-0.4, -0.52, f), 0, lerp(0, 0.2, f));
  } else if (id === 4) {
    // 4: Raspando o Cotovelo (Dirsek Sürtme) — teker üstündeyken dirsek aşağı/yan sürtme açısına iner, teker inene kadar sürer
    const f = entryF * lerp(0.45, 1.0, wheelieK);
    const scrapeJit = Math.sin(t * 16) * 0.03 * f;
    dy = -0.18 * f + scrapeJit;
    dz = -0.04 * f;
    drz = 0.28 * f;
    tor = lerp(0.5, 1.16, f);
    torZ = 0.26 * f;
    emTor = true;
    useCustomArms = true;

    lr.x = lerp(-1.36, -1.05, f); lr.s = lerp(2.1, 1.65, f); lr.z = -0.25 * f;
    ll.x = lerp(-1.36, -1.2, f); ll.s = lerp(2.1, 1.82, f); ll.z = 0.16 * f;

    // Sağ dirsek alçakta sürtünme pozisyonunda, önkol/el yukarı-içe kıvrık
    b.arms[0].sh.rotation.set(lerp(-0.95, 0.45, f) + scrapeJit, 0, lerp(0, -0.95, f));
    b.arms[0].el.rotation.set(lerp(-0.4, -1.35, f), 0, lerp(0, -0.35, f));
    b.arms[1].sh.rotation.set(lerp(-0.95, -1.25, f), 0, lerp(0, 0.45, f));
    b.arms[1].el.rotation.set(lerp(-0.4, -0.65, f), 0, lerp(0, 0.15, f));
  } else if (id === 5) {
    const f = sm(t / .3) * sm((1.8 - t) / .3); ar = al = lerp(-.95, -2.8, f); er = el = lerp(-.4, 0, f); arz = -.3 * f; alz = .3 * f; emTor = true;
  }

  if (!b.fallen) {
    b.rider.rotation.x += drx;
    b.rider.rotation.z += drz;
    b.rider.position.set(0, (b.riderY || 0) + dy, (b.riderZ || 0) + dz);
  }
  const ik = !b.fallen && b.grips && b.grips[0] && b.grips[1];
  if (ik) {
    b.rider.updateWorldMatrix(true, false);
    b.grips[0].updateWorldMatrix(true, false); b.grips[0].getWorldPosition(_T0); b.rider.worldToLocal(_T0);
    b.grips[1].updateWorldMatrix(true, false); b.grips[1].getWorldPosition(_T1); b.rider.worldToLocal(_T1);
  }
  if (ik && !emTor) {
    let best = .5, bd = 1e9;
    for (let k = 0; k <= 24; k++) {
      const c = .2 + k * .0375, sy = .85 + .25 * Math.cos(c), sz = .3 + .25 * Math.sin(c);
      const e = Math.abs((Math.hypot(_T0.y - sy, _T0.z - sz) + Math.hypot(_T1.y - sy, _T1.z - sz)) / 2 - .6);
      if (e < bd) { bd = e; best = c; }
    }
    b._tor = b._tor == null ? best : b._tor + (best - b._tor) * .25; tor = clamp(b._tor, .3, .95);
  }
  const shy = .85 + .25 * Math.cos(tor), shz = .3 + .25 * Math.sin(tor);
  b.torso.rotation.x = tor;
  b.torso.rotation.z = torZ;
  b.arms[0].sh.position.set(-.29, shy, shz); b.arms[1].sh.position.set(.29, shy, shz);
  b.head.position.set(0, .85 + .46 * Math.cos(tor) + .03, .3 + .46 * Math.sin(tor) + .03);
  b.head.rotation.x = emTor ? 0 : -(tor - .3) * .55;
  const eul = (i, a, z, e, ez) => { b.arms[i].sh.rotation.set(a, 0, z); b.arms[i].el.rotation.set(e, 0, ez); };
  if (!useCustomArms) {
    if (ik && id !== 5 && id !== 1 && id !== 4) {
      armIK3(b.arms[0].sh, b.arms[0].el, b.arms[0].sh.position, _T0, _P.set(-.6, -.75, -.35));
      armIK3(b.arms[1].sh, b.arms[1].el, b.arms[1].sh.position, _T1, _P.set(.6, -.75, -.35));
    } else {
      if (ik && (id === 1 || id === 4)) armIK3(b.arms[1].sh, b.arms[1].el, b.arms[1].sh.position, _T1, _P.set(.6, -.75, -.35)); else eul(1, al, alz, el, elz);
      eul(0, ar, arz, er, erz);
    }
  }
  b.finger.visible = fin;
  if (b.handRigs && b.handRigs.length >= 2) {
    b.handRigs.forEach((hr, sideIdx) => {
      const isRight = sideIdx === 0;
      const gripCurl = (id === 0 || id === 3 || (id === 1 && !isRight) || (id === 4 && !isRight)) ? 1 : 0.25;
      hr.fingers.forEach((fg, fIdx) => {
        if (fin && isRight && fIdx === 1) {
          fg.base.visible = false;
        } else {
          fg.base.visible = true;
          const waveAnim = (id === 4 && isRight) ? Math.sin(t * 14 + fIdx) * 0.25 : 0;
          const vicAnim = (id === 5 && (fIdx === 0 || fIdx === 1)) ? -0.35 : 0;
          fg.base.rotation.x = lerp(0.28, 0.72, gripCurl) + fIdx * 0.04 + waveAnim + vicAnim;
          fg.mid.rotation.x = lerp(0.22, 0.66, gripCurl) + fIdx * 0.03 + waveAnim + vicAnim;
        }
      });
      hr.thumbRoot.rotation.x = lerp(0.15, 0.52, gripCurl);
      hr.thumbDist.rotation.x = lerp(0.12, 0.45, gripCurl);
    });
  }
  b.legs[0].leg.rotation.set(lr.x, 0, lr.z); b.legs[0].shin.rotation.x = lr.s;
  b.legs[1].leg.rotation.set(ll.x, 0, ll.z); b.legs[1].shin.rotation.x = ll.s;
}
