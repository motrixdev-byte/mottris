'use strict';
/* game-03-world.js — Şehir (MXCity) kurulumu, colliders, slopeOf */
/* ================= ŞEHİR (js/city.js) ================= */
const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
const city = MXCity.build(scene);
const colliders = city.colliders, surfaceH = city.surfaceH;
function slopeOf(x, z, y, h) {
  const sx = Math.sin(h) * 1.3, sz = Math.cos(h) * 1.3;
  return Math.atan(clamp((surfaceH(x + sx, z + sz, y) - surfaceH(x - sx, z - sz, y)) / 2.6, -.5, .5));
}
