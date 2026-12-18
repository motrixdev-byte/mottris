'use strict';
/* game-10-walker.js — Yaya yürüyüş, biniş/iniş, applyPose */
/* ================= YAYA YÜRÜYÜŞ (MOTORDAN İNME / BİNME) ================= */
function poseWalker(b, id, t, st) {
  const TAU = Math.PI * 2, sm = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const k = clamp(st.fk == null ? 1 : st.fk, 0, 1), kk = sm(k), ph = st.fph || 0, spd = Math.abs(st.fsp || 0);
  const walkN = clamp(spd / 1.6, 0, 1), run = clamp((spd - 1.6) / 2.9, 0, 1);
  const amp = walkN * .5 + run * .42;
  const L1 = .48, L2 = .47;

  /* bacaklar: kalça-diz-ayak bileği, ayak yere paralel kalır */
  let depth = 0; const lp = [];
  for (let i = 0; i < 2; i++) {
    const phi = ph + i * Math.PI, th = -amp * Math.sin(phi);
    const flex = .07 + (.55 * walkN + 1.0 * run) * Math.pow(Math.max(0, Math.cos(phi - .25)), 1.2);
    const tot = th + flex, fr = tot > 0 ? -tot * .65 : -tot, fw = tot + fr;
    const d = L1 * Math.cos(th) + L2 * Math.cos(tot) + .082 * Math.cos(fw) + (fw > 0 ? .17 * Math.sin(fw) : .09 * Math.sin(-fw));
    depth = Math.max(depth, d); lp.push({ th, flex, fr });
  }
  for (let i = 0; i < 2; i++) {
    const sx = i === 0 ? -1 : 1, lg = b.legs[i], p = lp[i];
    lg.leg.rotation.set(lerp(-1.36, p.th, kk), 0, lerp(0, sx * .035, kk));
    lg.shin.rotation.x = lerp(2.1, p.flex, kk);
    if (lg.foot) lg.foot.rotation.x = lerp(0, p.fr, kk);
  }

  /* gövde */
  const bob = Math.sin(ph * 2) * .02 * amp;
  const tor = lerp(.5, .03 + .3 * run + bob, kk);
  const tz = lerp(.3, .15, kk);
  b.torso.position.set(0, .85, tz);
  b.torso.rotation.set(tor, lerp(0, -Math.sin(ph) * .1 * amp, kk), lerp(0, Math.sin(ph) * .03 * amp, kk));
  const shy = .85 + .25 * Math.cos(tor), shz = tz + .25 * Math.sin(tor);
  b.arms[0].sh.position.set(-.29, shy, shz); b.arms[1].sh.position.set(.29, shy, shz);
  b.head.position.set(0, .85 + .46 * Math.cos(tor) + .03, tz + .46 * Math.sin(tor) + .03);
  b.head.rotation.set(lerp(-.11, -tor * .65, kk), lerp(0, Math.sin(ph) * .05 * amp, kk), 0);

  /* kollar: bacaklara ters sallanma + kalın kollar için dışa açıklık */
  let fin = false;
  const aS = [], eS = [];
  for (let i = 0; i < 2; i++) {
    const sx = i === 0 ? -1 : 1, swing = -lp[i].th * .85;
    let a = swing + .02, e = -(.22 + .3 * walkN * amp + .75 * run + Math.max(0, -swing) * .5), z = sx * (.15 + .04 * run);
    if (id === 5 || (id === 1 && i === 0)) {
      const f = id === 5 ? sm(t / .3) * sm((1.8 - t) / .3) : sm(t / .25) * sm((1.6 - t) / .25);
      a = lerp(a, id === 5 ? -2.8 : -2.3, f) + (id === 1 ? Math.sin(t * 18) * .07 * f : 0);
      e = lerp(e, id === 5 ? 0 : -.25, f); z = lerp(z, id === 5 ? sx * .3 : -.2, f);
      if (id === 1) { fin = f > .2; b.finger.rotation.x = -Math.PI - (a + e); }
    }
    aS.push([a, z]); eS.push(e);
  }
  for (let i = 0; i < 2; i++) {
    b.arms[i].sh.rotation.set(lerp(-.95, aS[i][0], kk), 0, lerp(0, aS[i][1], kk));
    b.arms[i].el.rotation.set(lerp(-.4, eS[i], kk), 0, 0);
  }
  b.finger.visible = fin;
  if (b.handRigs) b.handRigs.forEach((hr, si) => {
    hr.fingers.forEach((fg, fi) => {
      if (fin && si === 0 && fi === 1) { fg.base.visible = false; return; }
      fg.base.visible = true; const vic = (id === 5 && fi < 2) ? -.35 : 0;
      fg.base.rotation.x = .45 + fi * .04 + vic; fg.mid.rotation.x = .4 + fi * .03 + vic;
    });
    hr.thumbRoot.rotation.x = .28; hr.thumbDist.rotation.x = .24;
  });

  /* konum: oturma noktasından yere doğru geçiş (zıplama kavisli) */
  const seatX = st.x + Math.sin(st.h) * (b.riderZ || 0), seatZ = st.z + Math.cos(st.h) * (b.riderZ || 0), seatY = st.y + .35 + (b.riderY || 0);
  const standY = (st.fy || 0) + depth - .5 + .004;
  b.rider.position.set(lerp(seatX, st.fx, kk), lerp(seatY, standY, kk) + Math.sin(kk * Math.PI) * .14, lerp(seatZ, st.fz, kk));
  b.rider.rotation.order = 'YXZ';
  b.rider.rotation.set(0, st.fh + angDiff(st.fh, st.h) * (1 - kk) + lerp(0, Math.sin(ph) * .07 * amp, kk), lerp(0, Math.sin(ph) * .03 * amp, kk));
}

function collideFoot(m) {
  const Rr = .38;
  for (const c of colliders) {
    if (m.fx < c.x0 - 1 || m.fx > c.x1 + 1 || m.fz < c.z0 - 1 || m.fz > c.z1 + 1 || m.fy + .25 > c.top || m.fy < c.y0) continue;
    const px = clamp(m.fx, c.x0, c.x1), pz = clamp(m.fz, c.z0, c.z1);
    const dx = m.fx - px, dz = m.fz - pz, d = Math.hypot(dx, dz);
    if (d >= Rr) continue;
    if (d > 1e-4) { m.fx = px + dx / d * Rr; m.fz = pz + dz / d * Rr; }
    else {
      const l = m.fx - c.x0, r = c.x1 - m.fx, t = m.fz - c.z0, b = c.z1 - m.fz, mn = Math.min(l, r, t, b);
      if (mn === l) m.fx = c.x0 - Rr; else if (mn === r) m.fx = c.x1 + Rr; else if (mn === t) m.fz = c.z0 - Rr; else m.fz = c.z1 + Rr;
    }
  }
  /* park halindeki motor engel olsun (motor ekseni boyunca kapsül) */
  const sh = Math.sin(m.h), ch = Math.cos(m.h);
  const rx = m.fx - m.x, rz = m.fz - m.z, along = clamp(rx * sh + rz * ch, -.55, 1.7);
  const cx = m.x + sh * along, cz = m.z + ch * along, ex = m.fx - cx, ez = m.fz - cz, ed = Math.hypot(ex, ez);
  if (ed < .5 && ed > 1e-4 && m.trans === 0) { m.fx = cx + ex / ed * .5; m.fz = cz + ez / ed * .5; }
}

function bikeSideSpot(m) { return { x: m.x + Math.cos(m.h) * .95, z: m.z - Math.sin(m.h) * .95 }; }

function toggleMount() {
  const m = me;
  if (m.fallen || m.trans || m.air || paused) return;
  if (!m.onFoot) {
    if (Math.abs(m.v) > 2.2 || m.w > .05) { toast('Önce motoru yavaşlat ve ön tekeri indir!'); return; }
    const sp = bikeSideSpot(m);
    Object.assign(m, { onFoot: true, trans: 1, tT: 0, fk: 0, fx: sp.x, fz: sp.z, fh: m.h, fph: 0, fsp: 0, fair: false, fvy: 0, emote: 0, v: 0, thr: 0, brk: 0 });
    m.fy = surfaceH(sp.x, sp.z, m.y);
    toast('Motordan indin. Yürümek: W/S, dönmek: A/D, koşmak: Shift, zıplamak: Boşluk. Tekrar binmek için F.');
  } else {
    const d = Math.hypot(m.fx - m.x, m.fz - m.z);
    if (d > 3.2) { toast('Motora çok uzaksın! Motorun yanına git.'); return; }
    Object.assign(m, { trans: 2, tT: 0, fsp: 0 });
  }
}

function stepFoot(dt, k) {
  const m = me, WB = city.bounds, sk = Math.min(1, dt * 5);
  /* park halindeki motor: stand üzerinde hafif yatık, motor kapalı */
  m.v = 0; m.vy = 0; m.thr = 0; m.brk = 0; m.dw = 0; m.kick = 0; m.slip = 0; m.clutch = 0; m.shake = 0; m.drK = 0; m.drAng = 0; m.stalled = false; m.air = false;
  m.w = lerp(m.w, 0, Math.min(1, dt * 6)); m.lb = lerp(m.lb, 0, sk); m.pit = lerp(m.pit || 0, 0, sk);
  m.lean = lerp(m.lean, .2, sk); m.steer = lerp(m.steer, .35, sk); m.rpm = lerp(m.rpm, 0, Math.min(1, dt * 3)); m.gear = 0;
  m.sl = lerp(m.sl, m.air ? 0 : slopeOf(m.x, m.z, m.y, m.h), 1 - Math.exp(-dt * 10));

  if (m.trans === 1) {
    m.tT += dt; m.fk = clamp(m.tT / .5, 0, 1); m.fsp = 0;
    if (m.tT >= .5) { m.trans = 0; m.fk = 1; }
  } else if (m.trans === 2) {
    m.tT += dt; m.fk = 1 - clamp(m.tT / .5, 0, 1); m.fsp = 0;
    if (m.tT >= .5) {
      Object.assign(m, { onFoot: false, trans: 0, fk: 0, v: 0, w: 0, dw: 0, lean: 0, slip: 0, steer: 0, gear: cfg.auto ? 1 : 0, rpm: .16, clutch: 0, stalled: false, kick: 0 });
      camH = m.h; return;
    }
  } else {
    const sIn = (k.KeyA || k.ArrowLeft ? 1 : 0) - (k.KeyD || k.ArrowRight ? 1 : 0);
    const fwd = ((k.KeyW || k.ArrowUp) ? 1 : 0) - ((k.KeyS || k.ArrowDown) ? 1 : 0), run = !!(k.ShiftLeft || k.ShiftRight);
    const tgt = fwd > 0 ? (run ? 4.6 : 1.75) : fwd < 0 ? -1.15 : 0;
    m.fsp += clamp(tgt - m.fsp, -dt * 12, dt * (run ? 6 : 8));
    m.fh += sIn * (2.3 - Math.min(1, Math.abs(m.fsp) * .12)) * dt;
    m.fx = clamp(m.fx + Math.sin(m.fh) * m.fsp * dt, WB.x0, WB.x1);
    m.fz = clamp(m.fz + Math.cos(m.fh) * m.fsp * dt, WB.z0, WB.z1);
    collideFoot(m);
    const gh = surfaceH(m.fx, m.fz, m.fy);
    if (m.fair) {
      m.fvy -= 22 * dt; m.fy += m.fvy * dt;
      if (m.fy <= gh) { m.fy = gh; m.fvy = 0; m.fair = false; }
    } else if (gh < m.fy - .6) { m.fair = true; m.fvy = 0; } else m.fy = gh;
    const sp = Math.abs(m.fsp), cyc = 1.5 + 1.3 * clamp((sp - 1.7) / 2.9, 0, 1);
    m.fph = (((m.fph + m.fsp / cyc * Math.PI * 2 * dt) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    if (city.inRiver(m.fx, m.fz, m.fy) || m.fy < -25) { const s2 = bikeSideSpot(m); m.fx = s2.x; m.fz = s2.z; m.fy = surfaceH(s2.x, s2.z, m.y); m.fsp = 0; toast('Suya düştün! Motorun yanına döndün.'); }
  }
}

function spinWheel(n, a) {
  const u = n.userData;
  if (u.axisV) { u.ang = ((u.ang || 0) + a) % (Math.PI * 2); n.quaternion.setFromAxisAngle(u.axisV, u.ang); }
  else n.rotation[u.ax || 'x'] += a;
}
function forkSuspension(b, st, dt) {
  const d = clamp(dt || .016, .004, .05), pv = b._pv == null ? st.v : b._pv; b._pv = st.v;
  const acc = clamp((st.v - pv) / d, -14, 14), k = (b.forkTravel || 0) / .05;
  let tgt = clamp(-acc * .0045, -.015, .05) * k;
  if (st.w > .25) tgt = -.02 * k; else if (st.w < -.1) tgt = .055 * k;
  b.fcV += ((tgt - b.fc) * 220 - b.fcV * 17) * d; b.fc += b.fcV * d;
  b.lowerG.position.copy(b.forkAx).multiplyScalar(b.fc / (b.fitS || 1));
}
function applyPose(b, st, dt) {
  const w = st.w, ft = st.f | 0;
  b.root.position.set(st.x, st.y, st.z); b.root.rotation.y = st.h; b.root.rotation.x = -(st.sl || 0);
  b.lean.rotation.z = -st.lean; b.pivot.rotation.x = -w + (st.pit || 0);
  if (w < 0 && !ft) b.pivot.position.set(0, .35 - 1.35 * Math.sin(w), 1.35 * (1 - Math.cos(w)));
  else b.pivot.position.set(0, .35, 0);
  const spin = st.v * dt / (b.wheelR || .34) * (b.spinDir || 1);
  spinWheel(b.fw, spin); spinWheel(b.rw, spin);
  { const ang = st.steer * .55 / (1 + Math.abs(st.v) * .08) + (st.lean || 0) * .07 * clamp(Math.abs(st.v) / 10, 0, 1) - (st.slip || 0) * .3;
    b.front.quaternion.setFromAxisAngle(STEER_AXIS, ang); if (b.steerG) b.steerG.quaternion.setFromAxisAngle(b.steerAx, ang * (b.steerGain == null ? 1 : b.steerGain)); }
  if (b.lowerG) forkSuspension(b, st, dt);
  const foot = !!st.foot;
  if (!!b.onFoot !== foot && !ft) {
    b.onFoot = foot;
    if (foot) { scene.add(b.rider); b.rider.rotation.order = 'YXZ'; if (b.tag) scene.add(b.tag); }
    else {
      b.pivot.add(b.rider); b.rider.position.set(0, b.riderY || 0, b.riderZ || 0); b.rider.rotation.set(0, 0, 0); b.rider.rotation.order = 'XYZ';
      b.torso.position.set(0, .85, .3); b.torso.rotation.set(.5, 0, 0);
      if (b.tag) { b.root.add(b.tag); b.tag.position.set(0, 2.5, 0); }
    }
  }
  if (b.onFoot && b.tag) b.tag.position.set(st.fx, (st.fy || 0) + 2.45, st.fz);
  if ((b.fallen | 0) !== ft) {
    b.fallen = ft;
    if (ft) {
      b.root.add(b.rider);
      if (ft === 1) { b.rider.position.set(-(Math.sign(st.lean) || 1) * .9, .65, .9); b.rider.rotation.x = Math.PI / 2; }
      else if (ft === 2) { b.rider.position.set(0, .65, 3); b.rider.rotation.x = Math.PI / 2; }
      else { b.rider.position.set(0, .65, -1.4); b.rider.rotation.x = -Math.PI / 2; }
    } else { b.pivot.add(b.rider); b.rider.position.set(0, b.riderY || 0, b.riderZ || 0); b.rider.rotation.x = 0; }
  }
  if (!ft && !b.onFoot) { b.rider.rotation.x = -(st.lb || 0) * .2; b.rider.rotation.z = -(st.lean || 0) * .14; }
}
