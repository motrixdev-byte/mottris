'use strict';
/* game-21-char-meta.js — Karakter anatomi meta + doku senkronu */
/* ================= KARAKTER ANATOMİ & DOKU SENKRONİZASYONU ================= */
const CHARACTER_ANATOMY_META = {
  style: 'Grau 2 Inspired Rider',
  hasHumanFace: true,
  hasAuthenticHelmet: true,
  hasShortSleeveShirt: true,
  hasTattooedArms: true,
  hasLongPants: true,
  hasArticulatedHandsAndFingers: true,
  hasThickMuscularArms: true,
  denseTattoos: true,
  canDismountAndWalk: true,
  fingerCountPerHand: 5,
  wheelieEmotes: {
    2: 'Mão no Chão',
    3: 'Grau de Pé / Surfando',
    4: 'Raspando o Cotovelo'
  }
};

function syncCharacterTextures(targetBike) {
  if (!targetBike) return;
  if (targetBike.teeMat && targetBike.teeMat.map) targetBike.teeMat.map.needsUpdate = true;
  if (targetBike.pantsMat && targetBike.pantsMat.map) targetBike.pantsMat.map.needsUpdate = true;
}

window.mxCharacterMeta = CHARACTER_ANATOMY_META;
window.syncCharacterTextures = syncCharacterTextures;
