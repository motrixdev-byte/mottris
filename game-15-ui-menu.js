'use strict';
/* game-15-ui-menu.js — Menü / ekranlar / UI */
/* ================= MENÜ / UI ================= */
const bike = makeBike(cfg.color, '', riderColors()); bike.isLocal = true;
initModel();
function showScreen(id) { $$('.screen').forEach(s => s.classList.toggle('on', s.id === 's-' + id)); if (id === 'main') { $('#m-name').textContent = cfg.name; $('#m-bike').textContent = M.name; } }
function hideScreens() { $$('.screen').forEach(s => s.classList.remove('on')); }
function renderRooms(list) {
  const box = $('#room-list'); box.replaceChildren();
  if (!list.length) box.append(el('div', 'status', 'Henüz oda yok. Bir oda oluştur.'));
  list.forEach(r => {
    const row = el('div', 'room'), info = el('div', 'room-info');
    info.append(el('b', '', r.name), el('span', '', r.map + ' · ' + r.count + '/' + r.max + ' oyuncu'), el('em', '', r.players.join(', ') || 'Boş'));
    const b = el('button', 'btn-s', 'KATIL'); b.disabled = r.count >= r.max;
    b.onclick = () => { send({ t: 'join', room: r.id, name: cfg.name, color: cfg.color, rc: riderColors(), bike: cfg.bike || '' }); };
    row.append(info, b); box.append(row);
  });
}
let roomPoll = null;
async function openOnline() {
  showScreen('online'); renderRooms([]);
  try { await connect(); send({ t: 'rooms' }); } catch (e) { return; }
  clearInterval(roomPoll); roomPoll = setInterval(() => { if ($('#s-online').classList.contains('on')) send({ t: 'rooms' }); }, 3000);
}
function startGame(room) {
  mode = 'play'; paused = false; hideScreens(); $('#pause').classList.add('hidden'); $('#hud').classList.remove('hidden');
  resetMe(); net.room = room; clearRemotes(); $('#chat-log').replaceChildren();
  $('#h-name').textContent = cfg.name; $('#h-bike').textContent = M.name; $('#h-room').textContent = room ? room.name : 'Tek oyunculu';
  $('#h-ping').parentElement.style.display = room ? '' : 'none';
  bike.paints.forEach(p => p.color.set(cfg.color)); setRiderColors(bike, riderColors());
}
function goMenu(silent) {
  if (net.room && !silent) send({ t: 'leave' });
  clearRemotes(); net.room = null; mode = 'menu'; paused = false;
  $('#hud').classList.add('hidden'); $('#pause').classList.add('hidden'); closeChat();
  resetMe(); showScreen('main');
}
function togglePause() { paused = !paused; $('#pause').classList.toggle('hidden', !paused); for (const c in keys) keys[c] = false; }
function addChat(name, text, sys) {
  const li = el('li', sys ? 'sys' : ''); if (name) li.append(el('b', '', name + ': ')); li.append(document.createTextNode(text));
  const log = $('#chat-log'); log.append(li); while (log.children.length > 8) log.firstChild.remove();
}
$$('[data-go]').forEach(b => b.onclick = () => {
  const g = b.dataset.go;
  if (g === 'play') startGame(null);
  else if (g === 'online') openOnline();
  else if (g === 'garage') { $('#g-name').value = cfg.name; renderGarage(); showScreen('garage'); }
  else if (g === 'admin') openAdmin();
  else if (g === 'settings') { $('#o-auto').checked = cfg.auto; $('#o-shadow').checked = cfg.shadows; $('#o-flip').checked = !!cfg.flip; $('#o-server').value = cfg.server; $('#o-pov').value = cfg.povH == null ? .05 : cfg.povH; $('#o-povp').value = cfg.povP == null ? .55 : cfg.povP; $('#o-povz').value = cfg.povZ == null ? 0 : cfg.povZ; $('#o-bal').value = cfg.balance == null ? .6 : cfg.balance; showScreen('settings'); }
  else if (g === 'exit') { showScreen('exit'); try { window.close(); } catch (e) {} }
});
$$('[data-back]').forEach(b => b.onclick = () => {
  if ($('#s-garage').classList.contains('on')) { cfg.name = ($('#g-name').value.trim() || cfg.name).slice(0, 16); }
  if ($('#s-settings').classList.contains('on')) {
    cfg.auto = $('#o-auto').checked; cfg.shadows = $('#o-shadow').checked; { const fl = $('#o-flip').checked; if (fl !== !!cfg.flip) { cfg.flip = fl; reloadCustomFit(); } } sun.castShadow = cfg.shadows; cfg.povH = parseFloat($('#o-pov').value); cfg.povP = parseFloat($('#o-povp').value); cfg.povZ = parseFloat($('#o-povz').value); cfg.balance = parseFloat($('#o-bal').value);
    const s = $('#o-server').value.trim(); if (s && s !== cfg.server) { cfg.server = s; if (net.ws) net.ws.close(); }
  }
  saveCfg(); clearInterval(roomPoll); showScreen('main');
});
const SW_EXTRA = ['#1b1b1b', '#ffffff'];
function swGroup(sel, cur, onPick) {
  const box = $(sel); box.replaceChildren();
  COLORS.concat(SW_EXTRA).forEach(c => { const b = el('button', 'sw' + (c.toLowerCase() === String(cur).toLowerCase() ? ' sel' : '')); b.style.background = c; b.setAttribute('aria-label', c); b.onclick = () => { onPick(c); renderSwatches(); }; box.append(b); });
  const inp = el('input', 'swc'); inp.type = 'color'; inp.value = /^#[0-9a-f]{6}$/i.test(cur) ? cur : '#ffffff'; inp.title = 'Özel renk';
  inp.oninput = () => onPick(inp.value); inp.onchange = () => renderSwatches(); box.append(inp);
}
function renderSwatches() {
  swGroup('#swatches', cfg.color, c => { MODS[modKey()] = Object.assign({}, MODS[modKey()], { color: c }); saveMods(); setBikeColor(c); saveCfg(); });
  [['#sw-j', 'jacket'], ['#sw-h', 'helmet'], ['#sw-p', 'pants']].forEach(([sel, k]) => swGroup(sel, cfg[k], c => { cfg[k] = c; setRiderColors(bike, riderColors()); saveCfg(); }));
}
function renderParts() {
  const box = $('#g-parts'); if (!box) return; box.replaceChildren();
  if (M.none || !customModel) { box.append(el('div', 'status', 'Dahili motor: parçalar otomatik.')); return; }
  [['Ön teker', M.front], ['Arka teker', M.rear], ['Boya materyali', M.paint], ['Gidon + ön takım', M.steer]].forEach(([k, v]) => {
    const row = el('div', 'kv'); row.append(el('span', '', k), el('b', v ? '' : 'miss', v ? (v.length > 46 ? v.slice(0, 44) + '…' : v) : 'bulunamadı')); box.append(row);
  });
}
const STAT_BARS = [['Hız', () => EF.speed], ['İvme', () => EF.power * EF.accel], ['Tutuş', () => EF.grip / PHD.grip], ['Fren', () => EF.brake / PHD.brake], ['Yatış', () => EF.agility / PHD.agility]];
function renderStats() {
  const box = $('#mod-stats'); if (!box) return; box.replaceChildren();
  STAT_BARS.forEach(([lab, f]) => { const v = f(), row = el('div', 'stat'), bar = el('i'), fill = el('b');
    fill.style.width = clamp(v / 1.6 * 100, 4, 100) + '%'; bar.append(fill); row.append(el('span', '', lab), bar, el('span', '', Math.round(v * 100))); box.append(row); });
}
function renderMods() {
  const box = $('#mod-rows'); box.replaceChildren(); const mods = curMods();
  MOD_PARTS.forEach(p => {
    const row = el('div', 'mrow'), seg = el('div', 'seg'); row.append(el('span', '', p.label + ' · ' + p.note));
    p.vals.forEach((v, i) => { const b = el('button', 'btn-s' + (mods[p.k] === v ? ' sel' : ''), p.lv[i]);
      b.onclick = () => { MODS[modKey()] = Object.assign({}, MODS[modKey()], { [p.k]: v }); saveMods(); applyEF(); renderGarage(); }; seg.append(b); });
    row.append(seg); box.append(row);
  });
}
function renderGarage() { $('#mod-name').textContent = M.name; renderBikeList(); renderSwatches(); renderParts(); renderMods(); renderStats(); }
window.onStatsChanged = () => { if ($('#s-garage').classList.contains('on')) renderStats(); };
$('#mod-reset').onclick = () => { const c = (MODS[modKey()] || {}).color; MODS[modKey()] = c ? { color: c } : {}; saveMods(); applyEF(); renderGarage(); };
$('#b-refresh').onclick = () => openOnline();
$('#b-create').onclick = async () => { try { await connect(); send({ t: 'create', name: $('#r-name').value, color: cfg.color, rc: riderColors(), bike: cfg.bike || '' } ); } catch (e) {} };
$('#p-resume').onclick = togglePause;
$('#p-menu').onclick = () => goMenu();
sun.castShadow = cfg.shadows; bike.paints.forEach(p => p.color.set(cfg.color)); $('#m-name').textContent = cfg.name;
