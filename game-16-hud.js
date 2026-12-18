'use strict';
/* game-16-hud.js — HUD (gösterge paneli) */
/* ================= HUD ================= */
const rpmBox = $('#rpm'); for (let i = 0; i < 24; i++) rpmBox.append(document.createElement('i'));
const rpmSegs = [...rpmBox.children];
const wMin = -.8, wMax = 1.6, wPct = w => (clamp(w, wMin, wMax) - wMin) / (wMax - wMin) * 100;
{ const s = $('#whl-safe'); s.style.bottom = wPct(.15) + '%'; s.style.height = (wPct(.95) - wPct(.15)) + '%'; }
let listT = 0, fpsN = 0, fpsT = 0;
function updateHud(dt) {
  const m = me;
  $('#h-spd').textContent = Math.round(Math.abs(m.onFoot ? m.fsp : m.v) * 3.6);
  $('#h-gear').textContent = m.gear === 0 ? 'N' : m.gear;
  const on = Math.round(clamp(m.rpm, 0, 1) * 24); rpmSegs.forEach((s, i) => { s.className = i < on ? 'on' + (i >= 19 ? ' red' : '') : ''; });
  $('#whl-mark').style.bottom = `calc(${wPct(m.w)}% - 2px)`;
  { const z = $('#whl-safe'); z.style.bottom = wPct(m.wbW - .3) + '%'; z.style.height = (wPct(m.wbW + .05) - wPct(m.wbW - .3)) + '%'; }
  $('#i-clutch').classList.toggle('act', m.clutch > .5);
  $('#i-auto').textContent = m.stalled ? 'MOTOR DURDU' : cfg.auto ? 'OTO VİTES' : 'MANUEL'; $('#i-auto').classList.toggle('act', m.stalled);
  $('#i-rpm').textContent = (m.stalled ? 0 : Math.round(1200 + (m.rpm - .16) / .84 * 10800)) + ' rpm';
  fpsN++; fpsT += dt; if (fpsT >= .5) { $('#h-fps').textContent = Math.round(fpsN / fpsT); fpsN = 0; fpsT = 0; }
  $('#h-ping').textContent = net.ping || '-';
  listT -= dt; if (listT <= 0) {
    listT = 1; const ul = $('#h-list'); ul.replaceChildren();
    ul.append(el('li', '', cfg.name + ' (sen)')); remotes.forEach(r => ul.append(el('li', '', r.name)));
    $('#h-cnt').textContent = 1 + remotes.size;
  }
}
