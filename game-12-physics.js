'use strict';
/* game-12-physics.js — Sürüş fiziği (me, stepMe, collide...) */
/* ================= SÜRÜŞ FİZİĞİ ================= */
const GMAX0 = [0, 13, 23, 34, 46, 59, 74];
const GACC0 = [0, 17, 13, 10, 8, 6.5, 5.5];
const GMAX = GMAX0.slice(), GACC = GACC0.slice();
const G = 9.81;
const PHD = { grip: 1.15, agility: 1, brake: 1, suspension: 1 };
const PH = Object.assign({}, PHD);
const EF = { power: 1, grip: PH.grip, brake: 1, agility: 1, suspension: 1, speed: 1, accel: 1 };
function applyEF() {
  const m = curMods();
  EF.power = M.power * (1 + .04 * m.eng);
  EF.grip = PH.grip * M.grip * (1 + .04 * m.tire);
  EF.brake = PH.brake * M.brake * (1 + .06 * m.brk);
  EF.agility = PH.agility * M.agility * (1 + .05 * m.susp);
  EF.suspension = PH.suspension * M.suspension;
  EF.speed = M.speed * (1 + .05 * m.gear); EF.accel = 1 - .06 * m.gear;
  for (let i = 1; i < 7; i++) { GMAX[i] = GMAX0[i] * EF.speed; GACC[i] = GACC0[i] * EF.accel; }
  if (window.onStatsChanged) window.onStatsChanged();
}
const me = { x: 40, y: 0, z: 0, h: 0, v: 0, vy: 0, sl: 0, air: false, slip: 0, steer: 0, lean: 0, w: 0, dw: 0, lb: 0, pit: 0,
  gear: 1, rpm: .16, clutch: 0, thr: 0, brk: 0, rb: 0, fallen: 0, fallT: 0, fallDir: 1, shiftCd: 0, cutT: 0,
  stalled: false, stT: 0, restart: 0, kick: 0, washT: 0, aLat: 0, emote: 0, emT: 0, emN: 0, balT: 0, shake: 0, wbW: .96, wbS: .92, armed: false, armUp: false, armT: 0,
  drK: 0, drT: 0, drAng: 0,
  onFoot: false, trans: 0, tT: 0, fk: 0, fx: 0, fy: 0, fz: 0, fh: 0, fph: 0, fsp: 0, fair: false, fvy: 0 };
const spawn = () => {
  const point = city.spawns.meetup;
  me.x = point.x + (Math.random() - .5) * 1.6;
  me.z = point.z + (Math.random() - .5) * 24;
  me.y = point.y;
  me.h = point.heading;
};
function resetMe() {
  spawn();
  Object.assign(me, { y: 0, v: 0, vy: 0, sl: 0, air: false, slip: 0, steer: 0, lean: 0, w: 0, dw: 0, lb: 0, pit: 0, gear: cfg.auto ? 1 : 0, rpm: .16, clutch: 0,
    thr: 0, brk: 0, fallen: 0, cutT: 0, stalled: false, stT: 0, kick: 0, washT: 0, emote: 0, balT: 0, shake: 0, armed: false, armUp: false,
    drK: 0, drT: 0, drAng: 0,
    onFoot: false, trans: 0, tT: 0, fk: 0, fsp: 0, fph: 0, fair: false, fvy: 0 });
  camH = me.h;
}
function crash(type = 1) { if (me.fallen) return; me.fallen = type; me.fallT = 0; me.fallDir = me.steer >= 0 ? 1 : -1; me.dw = 0; me.stalled = false; }
function remount() { Object.assign(me, { fallen: 0, v: 0, w: 0, dw: 0, lean: 0, slip: 0, gear: cfg.auto ? 1 : 0, rpm: .16, clutch: 0, stalled: false, kick: 0 }); }
function shiftGear(d) {
  const m = me; if (m.fallen || m.onFoot || cfg.auto || m.shiftCd > 0) return;
  const ng = m.gear + d; if (ng < 0 || ng > 6) return;
  m.gear = ng; m.shiftCd = .2;
  if (m.clutch < .5) { m.cutT = .2; if (d < 0 && ng > 0 && m.v / GMAX[ng] > 1.05) m.v *= .93; }
}

function collide(m) {
  const Rr = 0.8;
  for (const c of colliders) {
    if (m.x < c.x0 - 1.2 || m.x > c.x1 + 1.2 || m.z < c.z0 - 1.2 || m.z > c.z1 + 1.2 || m.y > c.top || m.y < c.y0) continue;
    const px = clamp(m.x, c.x0, c.x1), pz = clamp(m.z, c.z0, c.z1);
    let dx = m.x - px, dz = m.z - pz, d = Math.hypot(dx, dz), nx, nz;
    if (d >= Rr) continue;
    if (d > 1e-4) { nx = dx / d; nz = dz / d; m.x = px + nx * Rr; m.z = pz + nz * Rr; }
    else {
      const l = m.x - c.x0, r = c.x1 - m.x, t = m.z - c.z0, b = c.z1 - m.z, mn = Math.min(l, r, t, b);
      if (mn === l) { nx = -1; nz = 0; m.x = c.x0 - Rr; } else if (mn === r) { nx = 1; nz = 0; m.x = c.x1 + Rr; }
      else if (mn === t) { nx = 0; nz = -1; m.z = c.z0 - Rr; } else { nx = 0; nz = 1; m.z = c.z1 + Rr; }
    }
    const a = m.h - m.slip, impact = Math.max(0, -m.v * (Math.sin(a) * nx + Math.cos(a) * nz));
    if (impact > 11) crash(impact > 16 ? 2 : 1); else if (impact > .5) m.v *= .9;
  }
}

function stepMe(dt, k) {
  const m = me;
  if (m.onFoot) { stepFoot(dt, k); return; }
  if (m.fallen) {
    m.v *= Math.pow(.05, dt); m.slip = 0; m.thr = 0; m.brk = 0; m.dw = 0; m.kick = 0; m.drK = 0; m.drAng = 0;
    m.w = lerp(m.w, 0, Math.min(1, dt * 6)); m.lean = lerp(m.lean, m.fallDir * 1.45, Math.min(1, dt * 8));
    m.rpm = lerp(m.rpm, .15, Math.min(1, dt * 3)); m.fallT += dt; m.pit = lerp(m.pit || 0, 0, Math.min(1, dt * 6));
    m.x += Math.sin(m.h) * m.v * dt; m.z += Math.cos(m.h) * m.v * dt; m.y = surfaceH(m.x, m.z, m.y); m.sl = lerp(m.sl, 0, Math.min(1, dt * 6)); collide(m);
    if (k.KeyR && m.fallT > .8 && Math.abs(m.v) < 4) remount();
    return;
  }
  const sp = Math.abs(m.v), g = m.gear, r = g ? sp / GMAX[g] : 0;
  m.shiftCd = Math.max(0, m.shiftCd - dt); m.cutT = Math.max(0, m.cutT - dt);

  m.thr += clamp((k.KeyW ? 1 : 0) - m.thr, -dt * 10, dt * 6);
  m.brk += clamp((k.KeyS ? 1 : 0) - m.brk, -dt * 12, dt * 5);
  m.rb = k.Space ? 1 : 0;
  const clutchHeld = !!(k.ShiftLeft || k.ShiftRight), prevC = m.clutch;
  m.clutch = clutchHeld ? Math.min(1, m.clutch + dt * 9) : Math.max(0, m.clutch - dt * 6);
  const dRel = Math.max(0, (prevC - m.clutch) / dt), e = 1 - m.clutch;
  const wr = g ? .16 + .84 * Math.min(r, 1.2) : .16;

  if (cfg.auto && !clutchHeld && m.shiftCd === 0) {
    if (g === 0) m.gear = 1;
    else if (m.rpm > .93 && g < 6) { m.gear++; m.shiftCd = .45; m.cutT = .12; }
    else if (m.rpm < .3 && g > 1 && m.v > 0) { m.gear--; m.shiftCd = .45; }
  }
  if (!cfg.auto && !m.stalled && g > 0 && e > .8 && sp < 1 && m.thr < .12 && !m.air) {
    m.stT += dt; if (m.stT > .3) { m.stalled = true; m.stT = 0; m.restart = 0; toast('Motor durdu! Shift ile debriyajı çek.'); }
  } else m.stT = 0;
  if (m.stalled) { m.restart = (m.clutch > .7 || g === 0) ? m.restart + dt : 0; if (m.restart > .5) { m.stalled = false; m.rpm = .16; } }

  if (m.stalled) m.rpm = lerp(m.rpm, 0, Math.min(1, dt * 4));
  else {
    const free = .16 + .84 * m.thr, tgt = g > 0 ? lerp(free, wr, e) : free;
    m.rpm = lerp(m.rpm, clamp(tgt, .16, 1.03), Math.min(1, dt * (e > .7 && g > 0 ? 12 : 7)));
  }
  const powered = g > 0 && !m.stalled && m.cutT <= 0;

  const torque = (powered && m.rpm < .985) ? (.5 + 1.1 * m.rpm - .7 * m.rpm * m.rpm) : 0;
  let a = 0;
  if (!m.air && g > 0) {
    a += m.thr * GACC[g] * torque * e * 1.15 * EF.power;
    if (e > .2) {
      a -= (1 - m.thr) * (.4 + r * 2) * e;
      if (r > 1) a -= (r - 1) * 40 * e;
      if (m.stalled) a -= 3 * e;
    }
  }
  if (!m.air) a -= G * Math.sin(m.sl) * .85;
  let v = m.v; const v0 = v, aEng = a;
  const frontGrip = clamp(1 - Math.max(0, m.w) * 2.2, 0, 1);
  const avail = EF.grip * G, aLatN = G * Math.tan(Math.min(Math.abs(m.lean), 1.2));
  const longCap = Math.sqrt(Math.max(avail * avail - aLatN * aLatN, avail * avail * .04));
  let frontLoad = 0;
  if (!m.air) {
    if (v > .3) {
      const dem = m.brk * EF.brake * (7.3 * frontGrip + .6) + m.rb * EF.brake * 4.6;
      frontLoad = dem / longCap; a -= Math.min(dem, longCap * 1.02);
    }
    a -= v * .015 + .0006 * v * v;
  }
  if (v >= 0) v = Math.max(0, v + a * dt);
  if (k.KeyS && !k.KeyW && v <= .3 && !m.air && g !== 0) v = Math.max(-3.2, v - 5 * dt);
  else if (v < 0) v = Math.min(0, v + 8 * dt);
  { const aM = m.air ? 0 : (v - v0) / dt; m.pit = lerp(m.pit || 0, clamp(aM < 0 ? -aM * .013 : -aM * .0055, -.08, .16) * EF.suspension, Math.min(1, dt * 8)); }

  m.lb = lerp(m.lb, (k.ArrowDown ? 1 : 0) - (k.ArrowUp ? 1 : 0), Math.min(1, dt * 8));
  const lbB = Math.max(0, m.lb), lbF = Math.max(0, -m.lb);
  const phiW = .61 + lbB * .15 - lbF * .15, phiS = .65 + lbF * .12 - lbB * .06;
  m.wbW = Math.PI / 2 - phiW; m.wbS = Math.PI / 2 - phiS;
  const pw = m.w;
  if (!m.air) {
    let Tw = 0;
    if (m.armed) {
      if (m.w > .03) m.armUp = true; else m.armT -= dt;
      if ((m.armUp && m.w <= .001) || m.armT <= 0) { m.armed = false; m.armUp = false; }
    }
    if (powered && sp > 1) {
      if (dRel > 0 && m.rpm > wr + .15 && m.thr > .4) {
        const sg = m.rpm - wr;
        Tw += dRel * sg * 5.5;
        m.kick = Math.max(m.kick, sg * 1.2);
        m.armed = true; m.armUp = false; m.armT = .8;
      }
      if (m.armed && m.w > .03) Tw += m.thr * torque * e * 5.6;
    }
    const Ts = (m.w > .02 ? 0 : m.brk * Math.min(sp / 6, 1) * 5.6) + (m.brk > .3 ? lbF * 1.2 * Math.min(sp / 10, 1) : 0);
    const Twn = Tw - m.rb * 5.5 - m.brk * 2.5;
    const Gw = 5.2 * Math.cos(phiW + Math.max(0, m.w)), Gs = 8 * Math.cos(phiS + Math.max(0, -m.w));
    let N = 0;
    if (m.w > .001 || (m.w > -.001 && Twn > Gw)) N = Twn - Gw;
    else if (m.w < -.001 || Ts > Gs) N = Gs - Ts;
    else { m.w = 0; m.dw = 0; }
    m.dw += (N - 1.8 * m.dw) * dt;
    { const as = cfg.balance == null ? .6 : cfg.balance;
      if (as > 0 && sp > 3) {
        const kw = clamp((m.w - .25) / .2, 0, 1), ks = clamp((-m.w - .2) / .2, 0, 1);
        if (kw > 0) m.dw += (-(m.w - m.wbW) * 8 - m.dw * 2.4) * as * kw * dt;
        else if (ks > 0) m.dw += (-(m.w + m.wbS) * 8 - m.dw * 2.4) * as * ks * dt;
      } }
  } else m.dw += (-1.5 * m.w - 1.2 * m.dw) * dt;
  m.w += m.dw * dt;
  if (pw > 0 && m.w <= 0) {
    const imp = Math.max(0, -m.dw); m.w = 0; m.dw = imp > 1.5 ? imp * .15 : 0; m.shake = Math.max(m.shake, clamp(imp / 4, 0, 1));
    if (imp > 2.6 && sp > 10 && Math.abs(m.steer) > .5) { m.v = v; crash(1); return; }
  } else if (pw < 0 && m.w >= 0) { m.shake = Math.max(m.shake, clamp(m.dw / 4, 0, .7)); m.w = 0; m.dw = 0; }
  m.kick *= Math.exp(-dt * 2); m.shake = Math.max(0, m.shake - dt * 2.5);
  if (m.w > m.wbW + .3) { m.fallDir = Math.random() < .5 ? 1 : -1; m.v = v; crash(3); return; }
  if (m.w < -(m.wbS + .3)) { m.v = v; crash(2); return; }
  if (m.w > .5 && Math.abs(m.steer) > .65) m.balT += dt; else m.balT = Math.max(0, m.balT - dt);
  if (m.balT > .9) { m.v = v; crash(1); return; }

  const sIn = (k.KeyA || k.ArrowLeft ? 1 : 0) - (k.KeyD || k.ArrowRight ? 1 : 0);
  m.steer = lerp(m.steer, sIn, Math.min(1, dt * (sIn === 0 ? 10 : sp > 25 ? 5 : sp > 12 ? 6.5 : 8)));
  const leanAbs = Math.abs(m.lean);
  const slideP = m.air ? 0 : clamp((Math.max(0, aEng) / longCap - 1.3) * .7 * clamp((leanAbs - .25) / .35, 0, 1), 0, 1);
  const drA = !m.air && sp > 5 && !!m.rb && clutchHeld && m.w < .3;
  m.drK = lerp(m.drK, drA ? 1 : 0, Math.min(1, dt * (drA ? 6 : 5)));
  const drifting = !drA && m.drK < .05 && !m.air && sp > 6 && ((Math.abs(m.steer) > .3 && (m.rb > 0 || m.kick > .15)) || slideP > .12);
  const counter = Math.sign(m.steer) !== Math.sign(m.slip) && Math.abs(m.steer) > .3;
  const sTgt = drifting ? (Math.sign(m.steer || m.lean) || 1) * (m.rb ? .8 : slideP > .12 ? clamp(.12 + slideP * .45, .12, .5) : .5) : 0;
  m.slip = clamp(lerp(m.slip, sTgt, Math.min(1, dt * (drifting ? 4 : counter ? 9 : 4.5))), -.9, .9);
  if (m.drK > .01) {
    /* Derrapada: arka teker yılan gibi sağa-sola kayar, motor yaklaşık düz gider */
    m.drT += dt * (1 + sp * .01);
    const A = (.5 * clamp(sp / 12, 0, 1) + .05) * m.drK, na = Math.sin(m.drT * 7) * A + m.steer * .12 * m.drK;
    m.h += na - m.drAng; m.drAng = na; m.slip = na; m.shake = Math.max(m.shake, .25 * m.drK);
    v = Math.max(0, v - v * .18 * m.drK * dt);
  } else { m.drAng = 0; m.drT = 0; }
  if (drifting) v = Math.max(0, v - v * .22 * dt);
  const leanCap = Math.atan(avail / G) * .96;
  const standUp = 1 - clamp((frontLoad - .85) * .7, 0, .45);
  const leanTgt = m.steer * leanCap * clamp(sp / 8, 0, 1) * (drifting ? .85 : 1) * standUp * (m.w > .2 ? .5 : 1);
  m.lean += (leanTgt - m.lean) * (1 - Math.exp(-dt * EF.agility / (.08 + sp * .0032)));
  m.lean -= m.lean * clamp((frontLoad - .9) * 2.2, 0, 3) * dt;
  m.lean = clamp(m.lean, -.95, .95);
  const fHi = clamp((sp - 2) / 6, 0, 1), dirS = m.v >= 0 ? 1 : -1;
  let yaw = lerp(dirS * sp / 1.45 * Math.tan(m.steer * .62), G * Math.tan(m.lean) / Math.max(sp, 1), fHi);
  if (drifting) yaw *= 1.45;
  if (m.w > .15) yaw *= 1 - clamp(m.w, 0, .9) * .5;
  m.h += yaw * dt; m.aLat = Math.abs(yaw) * sp;
  if (!m.air && frontLoad > 1.2 && leanAbs > .3 && sp > 8 && m.w < .2 && !drifting) m.washT += dt * clamp((frontLoad - 1.2) * 2 + .4, .4, 1.6); else m.washT = Math.max(0, m.washT - dt * 2);
  if (m.washT > .6 || (drifting && m.brk > .6 && Math.abs(m.slip) > .5 && sp > 12)) { m.v = v; crash(1); return; }
  m.v = v;

  const dir = m.h - m.slip;
  const WB = city.bounds;
  m.x = clamp(m.x + Math.sin(dir) * m.v * dt, WB.x0, WB.x1); m.z = clamp(m.z + Math.cos(dir) * m.v * dt, WB.z0, WB.z1);
  if (m.air) {
    m.vy -= 22 * dt; m.y += m.vy * dt;
    const gh = surfaceH(m.x, m.z, m.y);
    if (m.y <= gh) { const imp = -m.vy; m.y = gh; m.vy = 0; m.air = false; if (Math.abs(m.w) > .75 || Math.abs(m.lean) > .8 || imp > 15) crash(1); else m.v *= .97; }
  } else {
    const gh = surfaceH(m.x, m.z, m.y);
    if (gh < m.y - .5) { m.air = true; m.vy = 0; } else m.y = gh;
  }
  { const slp = m.air ? 0 : slopeOf(m.x, m.z, m.y, m.h); m.sl = lerp(m.sl, slp, 1 - Math.exp(-dt * 10)); }
  if (city.inRiver(m.x, m.z, m.y) || m.y < -25) { toast('Nehre düştün! Başa dönüyorsun.'); resetMe(); return; }
  collide(m);
}

window.mxDebug = { me, stepMe, resetMe, cfg, colliders, PH, EF, applyEF, MODS, M, analyzeModel, normalizeNames, computeFit };
