'use strict';
/* game-17-admin.js — Admin: motor editörü */
/* ================= ADMİN: MOTOR EDİTÖRÜ ================= */
let adminView = 'orbit';
const AF = [['scale', 'Ölçek', .01, 5, .01], ['ox', 'Konum X (m)', -2, 2, .01], ['oy', 'Konum Y (m)', -2, 2, .01], ['oz', 'Konum Z (m)', -2, 2, .01], ['rot', 'Yön (°)', -180, 180, 1],
  ['riderY', 'Sürücü yüksekliği', -.6, 1, .01], ['riderZ', 'Sürücü ileri/geri', -1, 1, .01], ['wheelR', 'Teker yarıçapı (m)', .1, .8, .01]];
const PF = [['power', 'Güç', .4, 2.5, .05], ['speed', 'Azami hız', .6, 1.5, .01], ['grip', 'Tutuş', .6, 1.6, .01], ['brake', 'Fren', .5, 1.6, .01], ['agility', 'Yatış tepkisi', .5, 1.8, .01], ['suspension', 'Süspansiyon hareketi', 0, 2, .05]];
const RF = [['rake', 'Maşa eğimi / rake (°)', 12, 40, .5], ['steerGain', 'Direksiyon çarpanı (1 = normal)', 0, 2, .05], ['forkTravel', 'Ön süspansiyon hareketi (m)', 0, .12, .005]];
let adminRows = {}, physRows = {}, rigRows = {};
function makeRows(box, list, obj, onSet) {
  box.replaceChildren(); const rows = {};
  list.forEach(([k, lab, mn, mx, st]) => {
    const row = el('div', 'sl'), r = el('input'), n = el('input');
    r.type = 'range'; r.min = mn; r.max = mx; r.step = st; n.type = 'number'; n.step = st;
    const set = (v, from) => { v = parseFloat(v); if (!isFinite(v)) return; obj[k] = v; r.value = v; if (from !== n) n.value = +v.toFixed(3); onSet(k); };
    r.oninput = () => set(r.value, r); n.oninput = () => set(n.value, n);
    row.append(el('span', '', lab), r, n); box.append(row); rows[k] = { r, n };
  });
  return rows;
}
const syncRows = (rows, list, obj) => list.forEach(([k]) => { rows[k].r.value = obj[k]; rows[k].n.value = +(+obj[k]).toFixed(3); });
function buildAdmin() {
  adminRows = makeRows($('#a-fields'), AF, M, k => { saveM(); if (k !== 'power') reloadCustomFit(); });
  physRows = makeRows($('#a-phys'), PF, M, () => { saveM(); applyEF(); });
  rigRows = makeRows($('#a-rig-fields'), RF, M, () => { saveM(); reloadCustomFit(); });
}
function syncAdmin() {
  syncRows(adminRows, AF, M); syncRows(physRows, PF, M); syncRows(rigRows, RF, M); $('#a-wparts').checked = M.wheelAuto !== false;
  $('#a-name').value = M.name; $('#a-front').value = M.front; $('#a-rear').value = M.rear; $('#a-paint').value = M.paint; $('#a-steer').value = M.steer || '';
  $('#a-auto').checked = !!M.auto; $('#a-inv').checked = M.spinDir < 0; $('#a-axis').value = M.axis;
  const st = modelStats(), info = $('#a-info'), dn = $('#dl-nodes'), dm = $('#dl-mats');
  dn.replaceChildren(); dm.replaceChildren();
  if (!st) { info.textContent = M.none ? 'Dahili (düz) motor kullanılıyor' : 'Model yok: dahili motor kullanılıyor'; info.className = 'status'; return; }
  st.nodes.forEach(n => { const o = el('option'); o.value = n; dn.append(o); });
  st.mats.forEach(n => { const o = el('option'); o.value = n; dm.append(o); });
  info.textContent = modelLabel + ' · ' + Math.round(st.tri / 1000 * 10) / 10 + 'k üçgen · ' + st.nodes.length + ' parça · ' + st.mats.length + ' materyal · ham boyut ' + st.sz.x.toFixed(2) + '×' + st.sz.y.toFixed(2) + '×' + st.sz.z.toFixed(2);
  info.className = 'status ok';
}
window.onModelChanged = () => { if ($('#s-admin').classList.contains('on')) syncAdmin(); if ($('#s-garage').classList.contains('on')) renderGarage(); $('#m-bike').textContent = M.name; };
function openAdmin() { syncAdmin(); showScreen('admin'); }
async function handleFiles(files) {
  files = [...files]; if (!files.length) return;
  toast('Model yükleniyor…');
  try { const n = await loadFiles(files, { persist: true, fresh: true }); toast('Yeni motor yüklendi: ' + n + ' · ayarla, sonra "models klasörüne kaydet" ile herkese aç' + (M.front && M.rear ? '' : ' (teker adlarını elle seç)')); }
  catch (e) { console.warn(e); toast('Model yüklenemedi: ' + (e && e.message || e)); }
}
buildAdmin();
$('#a-file').onchange = e => { handleFiles(e.target.files); e.target.value = ''; };
const drop = $('#a-drop');
addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
addEventListener('dragleave', e => { if (!e.relatedTarget) drop.classList.remove('over'); });
addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); if (e.dataTransfer && e.dataTransfer.files.length) handleFiles(e.dataTransfer.files); });
$('#a-name').oninput = e => { M.name = e.target.value.slice(0, 40); saveM(); $('#m-bike').textContent = M.name; };
['front', 'rear', 'paint', 'steer'].forEach(k => { $('#a-' + k).onchange = e => { M[k] = e.target.value.trim(); saveM(); reloadCustomFit(); }; });
$('#a-wparts').onchange = e => { M.wheelAuto = e.target.checked; saveM(); reloadCustomFit(); };
$('#a-v2').onclick = () => { if (!customModel) return toast('Önce bir model seç'); Object.assign(M, { v: 2, spinDir: 1, axis: 'auto' }); saveM(); reloadCustomFit(); syncAdmin(); toast('Rig v2 açıldı. Teker dönüşü ters ise "Teker dönüşünü ters çevir"i işaretle'); };
window.onRigChanged = r => {
  const e = $('#a-rig'); if (!e) return; if (!r) { e.textContent = 'Rig: dahili motor'; e.className = 'status'; return; }
  const sh = a => a.length ? a.length + ' parça' : 'YOK';
  e.textContent = 'Rig v' + (M.v >= 2 ? 2 : '1 (eski)') + ' · ön teker: ' + sh(r.front) + ' · arka teker: ' + sh(r.rear) + ' · gidon/ön takım: ' + sh(r.steer) + (r.lower.length ? ' (' + r.lower.length + ' tanesi süspansiyonla iner)' : '') + (r.warn.length ? ' · ⚠ ' + r.warn.join(' · ') : '');
  e.className = 'status' + (r.warn.length ? '' : ' ok');
};
$('#a-auto').onchange = e => { M.auto = e.target.checked; saveM(); reloadCustomFit(); };
$('#a-inv').onchange = e => { M.spinDir = e.target.checked ? -1 : 1; saveM(); reloadCustomFit(); };
$('#a-axis').onchange = e => { M.axis = e.target.value; saveM(); reloadCustomFit(); };
$('#a-phys-reset').onclick = () => { Object.assign(M, { power: 1, speed: 1, grip: 1, brake: 1, agility: 1, suspension: 1 }); saveM(); applyEF(); syncAdmin(); };
$('#a-detect').onclick = () => { if (!customModel) return toast('Önce bir model seç'); Object.assign(M, analyzeModel(customModel), { auto: true, axis: 'auto', v: 2, spinDir: 1 }); saveM(); reloadCustomFit(); syncAdmin(); renderParts(); toast('Parçalar otomatik belirlendi'); };
$('#a-swap').onclick = () => { const f = M.front; M.front = M.rear; M.rear = f; saveM(); reloadCustomFit(); syncAdmin(); toast('Ön / arka teker değiştirildi'); };
$('#a-rot90').onclick = () => { M.rot = ((M.rot + 90 + 180) % 360) - 180; saveM(); syncAdmin(); reloadCustomFit(); };
$('#a-rot180').onclick = () => { M.rot = ((M.rot + 180 + 180) % 360) - 180; saveM(); syncAdmin(); reloadCustomFit(); };
$('#a-zero').onclick = () => { Object.assign(M, { scale: 1, ox: 0, oy: 0, oz: 0, rot: 0, riderY: MDEF.riderY, riderZ: 0, wheelR: .34, spinDir: 1, axis: 'auto' }); saveM(); syncAdmin(); reloadCustomFit(); };
$('#a-default').onclick = async () => {
  try { await idb.del('bike'); } catch (e) {}
  await (catalogPromise = loadCatalog());
  if (catalog.length) selectModel(catalog.some(c => c.id === 'bike.glb') ? 'bike.glb' : catalog[0].id); else { useBuiltinBike(); Object.assign(M, MDEF); cfg.bike = ''; saveCfg(); saveM(); syncAdmin(); loadCustom(CUSTOM.urls); }
  toast('Varsayılan modele dönüldü');
};
$('#a-builtin').onclick = async () => { try { await idb.del('bike'); } catch (e) {} selectModel(''); toast('Dahili motor seçildi'); };

const CFG_KEYS = ['v', 'name', 'auto', 'scale', 'ox', 'oy', 'oz', 'rot', 'riderY', 'riderZ', 'wheelR', 'power', 'speed', 'grip', 'brake', 'agility', 'suspension', 'rake', 'steerGain', 'forkTravel', 'wheelAuto', 'front', 'rear', 'paint', 'steer', 'axis', 'spinDir'];
const cfgForSave = () => { const o = {}; CFG_KEYS.forEach(k => { let v = M[k]; if (typeof v === 'number') v = +v.toFixed(4); if (typeof v === 'string') v = v.trim(); o[k] = v; }); return o; };
async function serverCall(fd) {
  const pw = $('#a-pw').value; if (!pw) { toast('Admin şifresini yaz'); return null; }
  try { sessionStorage.setItem('mx_pw', pw); } catch (e) {}
  fd.append('pw', pw);
  try { const r = await fetch('models/save.php', { method: 'POST', body: fd }); const j = await r.json(); if (!j.ok) throw new Error(j.error || 'hata'); return j; }
  catch (e) { toast('Sunucu: ' + (e.message || e)); return null; }
}
$('#a-publish').onclick = async () => {
  const fd = new FormData(); let id = cfg.bike;
  if (M.none) return toast('Dahili motor yayınlanamaz');
  if (!id) {
    const main = lastFiles && lastFiles.find(f => /\.(glb|gltf)$/i.test(f.name)); if (!main) return toast('Önce bir model yükle');
    id = main.name.replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 80); lastFiles.forEach(f => fd.append('files[]', f, f.name));
  }
  fd.append('id', id); fd.append('cfg', JSON.stringify(cfgForSave()));
  toast('Sunucuya gönderiliyor…');
  const j = await serverCall(fd); if (!j) return;
  modelCache.delete(id); await (catalogPromise = loadCatalog()); await selectModel(id); toast('Herkese açıldı: ' + id);
};
$('#a-del').onclick = async () => {
  const id = cfg.bike; if (!id) return toast('Silinecek sunucu motoru seçili değil (Garaj\'dan seç)');
  if (!confirm(id + ' sunucudan silinsin mi? Tüm oyuncular için kalkar.')) return;
  const fd = new FormData(); fd.append('del', id); const j = await serverCall(fd); if (!j) return;
  modelCache.delete(id); await (catalogPromise = loadCatalog()); selectModel(''); toast('Silindi: ' + id);
};
try { $('#a-pw').value = sessionStorage.getItem('mx_pw') || ''; } catch (e) {}
$$('[data-view]').forEach(b => b.onclick = () => { adminView = b.dataset.view; $$('[data-view]').forEach(x => x.classList.toggle('sel', x === b)); });
