'use strict';
/* game-14-network.js — Çok oyunculu ağ (WebSocket) */
/* ================= AĞ ================= */
const net = { ws: null, room: null, ping: 0, pending: null, last: 0 };
const remotes = new Map();
function send(o) { if (net.ws && net.ws.readyState === 1) net.ws.send(JSON.stringify(o)); }
function setStatus(t, ok) { const s = $('#net-status'); s.textContent = t; s.classList.toggle('ok', !!ok); }
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('show'), 3200); }

function connect() {
  if (net.ws && net.ws.readyState === 1) return Promise.resolve();
  if (net.pending) return net.pending;
  setStatus('Sunucuya bağlanılıyor…');
  net.pending = new Promise((res, rej) => {
    let ws, opened = false;
    try { ws = new WebSocket(cfg.server); } catch (e) { net.pending = null; setStatus('Geçersiz sunucu adresi'); return rej(e); }
    const to = setTimeout(() => { try { ws.close(); } catch (e) {} }, 5000);
    ws.onopen = () => { opened = true; clearTimeout(to); net.ws = ws; net.pending = null; send({ t: 'hello', name: cfg.name, color: cfg.color, rc: riderColors(), bike: cfg.bike || '' }); setStatus('Bağlı: ' + cfg.server, true); res(); };
    ws.onmessage = ev => { try { onMsg(JSON.parse(ev.data)); } catch (e) {} };
    ws.onclose = () => {
      clearTimeout(to); net.pending = null;
      if (opened) { net.ws = null; setStatus('Bağlantı koptu'); if (net.room) { toast('Sunucu bağlantısı koptu'); goMenu(true); } }
      else { setStatus('Sunucuya bağlanılamadı. server/server.php çalışıyor mu?'); rej(new Error('ws')); }
    };
  });
  net.pending.catch(() => {});
  return net.pending;
}

function onMsg(d) {
  switch (d.t) {
    case 'rooms': renderRooms(d.list); break;
    case 'joined': startGame(d.room); d.players.forEach(addRemote); break;
    case 'pj': addRemote(d); addChat('', d.name + ' odaya katıldı', true); break;
    case 'pl': { const r = remotes.get(d.id); if (r) { addChat('', r.name + ' ayrıldı', true); removeRemote(d.id); } break; }
    case 's': {
      const r = remotes.get(d.id); if (!r) break;
      let ev = d.e | 0; const isFoot = ev >= 100 || (d.p || 0) >= 500; if (ev >= 100) ev -= 100;
      r.helm = ev >= 20; if (ev >= 20) ev -= 20;
      if (isFoot) {
        Object.assign(r.tgt, { x: d.l, y: (d.p || 1000) - 1000, z: d.sl, h: d.st, w: 0, pit: 0, lean: .2, v: 0, slip: 0, steer: .35, f: 0, e: ev, n: d.n || 0,
          fo: 1, fx: d.x, fy: d.y, fz: d.z, fh: d.h, fs: d.v || 0 });
      } else {
        Object.assign(r.tgt, { x: d.x, y: d.y, z: d.z, h: d.h, w: d.w, pit: d.p || 0, lean: d.l, v: d.v, slip: d.sl, steer: d.st, f: d.f, e: ev, n: d.n || 0, fo: 0 });
      }
      if (!r.seen) { r.seen = true; Object.assign(r.cur, r.tgt); r.bike.root.visible = true; }
      break;
    }
    case 'chat': addChat(d.name, d.m); break;
    case 'pong': net.ping = Date.now() - d.c; break;
    case 'err': toast(d.m); break;
  }
}
const newState = () => ({ sl: 0, x: 0, y: 0, z: 0, h: 0, w: 0, pit: 0, lean: 0, v: 0, slip: 0, steer: 0, f: 0, e: 0, n: 0, fo: 0, fx: 0, fy: 0, fz: 0, fh: 0, fs: 0, foot: false, fk: 0, fph: 0, fsp: 0 });
function addRemote(p) {
  if (remotes.has(p.id)) return;
  const bike = makeBike(p.color, p.name, p.rc); bike.root.visible = false; bike.mid = p.bike || ''; ensureRemoteModel(bike);
  remotes.set(p.id, { id: p.id, name: p.name, bike, tgt: newState(), cur: newState(), seen: false, en: 0, emT: 0 });
}
function removeRemote(id) { const r = remotes.get(id); if (!r) return; scene.remove(r.bike.root); if (r.bike.onFoot) { scene.remove(r.bike.rider); if (r.bike.tag) scene.remove(r.bike.tag); } remotes.delete(id); }
function clearRemotes() { [...remotes.keys()].forEach(removeRemote); }
function updateRemotes(dt) {
  const kk = 1 - Math.exp(-dt * 10);
  for (const r of remotes.values()) {
    if (!r.seen) continue;
    const t = r.tgt, c = r.cur, a = t.h - t.slip;
    t.x += Math.sin(a) * t.v * dt; t.z += Math.cos(a) * t.v * dt;
    if (Math.hypot(t.x - c.x, t.z - c.z) > 15) { c.x = t.x; c.z = t.z; }
    c.x += (t.x - c.x) * kk; c.y += (t.y - c.y) * kk; c.z += (t.z - c.z) * kk;
    c.h += angDiff(c.h, t.h) * kk;
    for (const p of ['w', 'lean', 'v', 'slip', 'steer', 'pit']) c[p] += (t[p] - c[p]) * kk;
    if (t.n !== r.en) { r.en = t.n; r.emT = 0; }
    let activeEm = t.e;
    if (WHEELIE_EMOTES.has(activeEm) && !isWheelieActive(c)) {
      activeEm = 0;
      r.emT = 0;
    } else if (activeEm) {
      r.emT += dt;
    }
    { /* yaya durum eşitleme */
      const wantFoot = t.fo ? 1 : 0;
      if (t.fo) {
        if (c.fk < .02) { c.fx = t.fx; c.fy = t.fy; c.fz = t.fz; c.fh = t.fh; }
        else { c.fx += (t.fx - c.fx) * kk; c.fy += (t.fy - c.fy) * kk; c.fz += (t.fz - c.fz) * kk; c.fh += angDiff(c.fh, t.fh) * kk; }
      }
      c.fk += clamp(wantFoot - c.fk, -dt * 2, dt * 2); c.fsp += (t.fs - c.fsp) * kk;
      const sp2 = Math.abs(c.fsp), cyc = 1.5 + 1.3 * clamp((sp2 - 1.7) / 2.9, 0, 1);
      c.fph = (((c.fph + c.fsp / cyc * Math.PI * 2 * dt) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      c.foot = c.fk > .001; if (c.foot && !t.f) c.lean = .2;
      { const hOn = !!r.helm && !c.foot; r.bike.helmetGroup.visible = hOn; r.bike.hoodUp.visible = !hOn; r.bike.hoodDown.visible = hOn; }
    }
    c.f = t.f; c.sl += (slopeOf(c.x, c.z, c.y, c.h) - (c.sl || 0)) * kk; applyPose(r.bike, c, dt); poseRider(r.bike, t.f ? 0 : activeEm, r.emT, c); maybeSmoke(r, c, dt, Math.abs(c.slip) > .2 && c.v > 5);
  }
}
function sendState(now) {
  if (!net.room || now - net.last < 66) return; net.last = now;
  const m = me, q = n => Math.round(n * 100) / 100;
  if (m.onFoot && m.trans !== 2) {
    /* Yaya: yürüyen konum x/y/z/h alanlarında; park halindeki motor l/sl/p/st alanlarında; bayrak e>=100 ve p>=500 */
    send({ t: 's', x: q(m.fx), y: q(m.fy), z: q(m.fz), h: q(m.fh), w: 0, p: q(m.y) + 1000, l: q(m.x), v: q(m.fsp), sl: q(m.z), st: q(m.h), f: 0, g: 0, e: 100 + (m.emote | 0), n: m.emN });
    return;
  }
  send({ t: 's', x: q(m.x), y: q(m.y), z: q(m.z), h: q(m.h), w: q(m.w), p: q(m.pit || 0), l: q(m.lean), v: q(m.v), sl: q(m.slip), st: q(m.steer), f: m.fallen | 0, g: m.gear, e: (m.emote | 0) + (cfg.helm ? 20 : 0), n: m.emN });
}
setInterval(() => { if (net.ws) send({ t: 'ping', c: Date.now() }); }, 2000);
