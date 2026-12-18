'use strict';
/* game-19-foot-hint.js — Yaya ipucu */
/* ================= YAYA İPUCU ================= */
const footHint = el('div');
Object.assign(footHint.style, { position: 'fixed', left: '50%', bottom: '14%', transform: 'translateX(-50%)', padding: '8px 18px', background: 'rgba(10,14,22,.74)', color: '#fff', font: '600 15px system-ui,sans-serif', borderRadius: '10px', zIndex: 20, pointerEvents: 'none', display: 'none', letterSpacing: '.02em' });
document.body.append(footHint);
function updateFootHint() {
  let t = '';
  if (mode === 'play' && !paused && !me.fallen && !me.trans) {
    if (me.onFoot) { if (Math.hypot(me.fx - me.x, me.fz - me.z) < 3.2) t = 'F — Motora bin'; }
    else if (!me.air && Math.abs(me.v) < 2.2 && me.w < .05) t = 'F — Motordan in';
  }
  if (footHint.textContent !== t) footHint.textContent = t;
  footHint.style.display = t ? 'block' : 'none';
}
{ const hp = $('#help'); if (hp) { hp.append(el('div', '', 'S: ön fren  ·  Boşluk: arka fren  ·  Boşluk + Shift: Derrapada (arka tekeri yılan gibi kaydır)')); hp.append(el('div', '', 'H: Kask tak / çıkar (varsayılan: kasksız, kapüşon yukarıda)')); hp.append(el('div', '', 'F: Motordan in / bin  ·  Yürürken W/S ileri-geri, A/D dön, Shift koş, Boşluk zıpla')); } }
