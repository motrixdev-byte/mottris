
'use strict';
/* game-18-garage.js — MOTRIX Favela Custom Garage
   Mevcut GX/GZ koordinatlarını ve garage arayüzünü korur.
   Sürücü pozu poseRider tarafından yönetilir; burada poseRider ezilmez.
*/
const GX = 4000, GZ = 4000, GY = .16;

const garage = (() => {
  const grp = new THREE.Group();
  grp.position.set(GX, 0, GZ);
  grp.visible = false;
  scene.add(grp);

  const W = 18, D = 16, H = 6.2;
  const mat = (color, roughness = .85, metalness = 0, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

  const concrete = mat(0x77716a, .98);
  const concreteDark = mat(0x353535, .98);
  const brickRed = mat(0x754337, .96);
  const brickOrange = mat(0x9a5b3d, .95);
  const metal = mat(0x25282b, .72, .55);
  const rusty = mat(0x59483b, .82, .35);
  const wood = mat(0x68472f, .94);
  const woodDark = mat(0x392a20, .98);
  const rubber = mat(0x101112, .98);
  const red = mat(0xa51f25, .65, .12);
  const yellow = mat(0xd2a63b, .72, .08);
  const dirtyWhite = mat(0xc4b9a5, .9);
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xffd6a0 });
  const neonMat = new THREE.MeshStandardMaterial({
    color: 0xff3038,
    emissive: 0xb40016,
    emissiveIntensity: 2.2,
    roughness: .35,
    metalness: .15
  });

  const add = (geometry, material, x, y, z, parent = grp, rx = 0, ry = 0, rz = 0) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const box = (w, h, d, material, x, y, z, parent = grp, rx = 0, ry = 0, rz = 0) =>
    add(new THREE.BoxGeometry(w, h, d), material, x, y, z, parent, rx, ry, rz);

  const cylinder = (rt, rb, h, material, x, y, z, parent = grp, rx = 0, ry = 0, rz = 0, seg = 18) =>
    add(new THREE.CylinderGeometry(rt, rb, h, seg), material, x, y, z, parent, rx, ry, rz);

  // ANA BETON ZEMİN
  box(W, .24, D, concreteDark, 0, -.13, 0);
  add(
    new THREE.PlaneGeometry(W, D),
    mat(0x625d56, .99),
    0, .002, 0, grp, -Math.PI / 2
  );

  // ARKA TUĞLA DUVAR
  box(W, H, .28, brickRed, 0, H / 2, -D / 2);

  for (let i = 0; i < 34; i++) {
    const x = -8.25 + (i % 9) * 2.05;
    const y = .45 + Math.floor(i / 9) * 1.35;

    box(
      .55 + (i % 3) * .28,
      .22 + (i % 2) * .24,
      .035,
      i % 3 ? concrete : dirtyWhite,
      x, y, -D / 2 + .16,
      grp, 0, 0, (i % 2 ? .06 : -.05)
    );
  }

  // YAN DUVARLAR — ÖN TARAF AÇIK
  box(.24, H, D, concrete, -W / 2, H / 2, 0);
  box(.24, H, D, brickOrange, W / 2, H / 2, 0);

  box(.035, .75, D, concreteDark, -W / 2 + .14, .38, 0);
  box(.035, .75, D, concreteDark, W / 2 - .14, .38, 0);

  // KISMİ TENEKE ÇATI
  box(W, .18, 8.8, metal, 0, H, -3.55);

  for (let x = -8.5; x <= 8.5; x += 2.1) {
    box(.12, .16, 9.0, rusty, x, H - .13, -3.5);
  }

  for (let z = -7.6; z <= .7; z += 1.35) {
    box(W, .035, .09, rusty, 0, H - .10, z);
  }

  // GİRİŞ ÜSTÜ SAÇAK VE KEPENK KUTUSU
  box(W, .22, 1.0, rusty, 0, 5.45, 7.55);
  box(W - .5, .32, .42, metal, 0, 5.72, 7.42);

  // GİRİŞ KOLONLARI: SADECE KENARLARDA.
  // ORTADAKİ KOLON KALDIRILDI; KAMERA GÖRÜŞÜ AÇIK.
  for (const x of [-8.5, 8.5]) {
    box(.18, 5.35, .18, rusty, x, 2.67, 7.65);
  }

  // FAVELA EV CEPHELERİ
  const makeHouse = (x, z, color, trim) => {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    grp.add(group);

    const wallMat = mat(color, .96);
    const trimMat = mat(trim, .9);

    box(4.2, 5.4, .45, wallMat, 0, 2.7, 0, group);
    box(4.35, .22, .62, concreteDark, 0, 5.48, 0, group);

    // PENCERE
    box(1.25, 1.15, .08, trimMat, -.9, 3.55, .27, group);
    box(1.05, .95, .06, mat(0x18232a, .25, .25), -.9, 3.55, .32, group);
    box(.07, 1.12, .10, rusty, -.9, 3.55, .39, group);
    box(1.28, .07, .10, rusty, -.9, 3.55, .39, group);

    // KAPI
    box(.95, 2.1, .09, woodDark, .95, 1.08, .28, group);
    box(.08, .08, .05, yellow, 1.27, 1.08, .36, group);

    // CEPHE BANDI
    box(4.22, .22, .49, trimMat, 0, .48, .02, group);

    return group;
  };

  makeHouse(-11.4, 1.5, 0x9a583e, 0xd3a64d);
  makeHouse(11.4, 2.0, 0x52756c, 0xc45b43);

  // UZAK FAVELA SİLÜETİ
  for (let i = 0; i < 7; i++) {
    const x = -16 + i * 5.25;
    const h = 4.2 + (i % 3) * 1.35;

    const c = [
      0x9b6047, 0x58766d, 0xb08a4e,
      0x765b83, 0x9b493e, 0x657b91, 0xb16b48
    ][i];

    box(3.8, h, 2.2, mat(c, .98), x, h / 2, 13.5);
    box(3.95, .18, 2.3, concreteDark, x, h + .08, 13.5);

    box(.72, .9, .08, mat(0x18232a, .3), x - .8, h * .62, 12.34);
    box(.72, .9, .08, mat(0x18232a, .3), x + .8, h * .62, 12.34);
  }

  // MOTRIX GRAFİTİSİ
  const graffitiCanvas = document.createElement('canvas');
  graffitiCanvas.width = 1200;
  graffitiCanvas.height = 440;

  const g = graffitiCanvas.getContext('2d');
  g.clearRect(0, 0, 1200, 440);

  g.save();
  g.translate(600, 225);
  g.rotate(-.035);

  g.font = '900 205px Impact, Arial Black, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';

  g.lineWidth = 28;
  g.strokeStyle = '#171412';
  g.strokeText('MOTRIX', 0, 0);

  g.lineWidth = 9;
  g.strokeStyle = '#e5c6a0';
  g.strokeText('MOTRIX', 0, 0);

  g.fillStyle = '#bd302b';
  g.fillText('MOTRIX', 0, 0);

  // SPREY SIÇRAMALARI
  for (let i = 0; i < 75; i++) {
    const px = (i * 173) % 1120 - 560;
    const py = (i * 97) % 300 - 150;

    g.fillStyle = i % 2
      ? 'rgba(190,45,38,.45)'
      : 'rgba(220,190,150,.35)';

    g.beginPath();
    g.arc(px, py, 2 + (i % 5), 0, Math.PI * 2);
    g.fill();
  }

  g.restore();

  const graffitiTex = new THREE.CanvasTexture(graffitiCanvas);
  graffitiTex.anisotropy = 8;

  const graffitiMat = new THREE.MeshBasicMaterial({
    map: graffitiTex,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide
  });

  box(10.2, 3.65, .07, concreteDark, 0, 3.55, -D / 2 + .18);

  add(
    new THREE.PlaneGeometry(9.2, 3.15),
    graffitiMat,
    0, 3.55, -D / 2 + .225
  );

  // SOL DUVAR LASTİK RAFI
  box(.18, 3.9, 6.8, metal, -8.25, 1.95, -.45);

  for (const y of [.7, 1.85, 3.0]) {
    box(1.05, .13, 6.65, wood, -7.62, y, -.45);

    for (let z = -3.0; z <= 2.5; z += 1.35) {
      add(
        new THREE.TorusGeometry(.31, .105, 9, 20),
        rubber,
        -7.55, y + .29, z,
        grp, Math.PI / 2
      );
    }
  }

  // LASTİK YIĞINI
  for (let i = 0; i < 4; i++) {
    const tire = add(
      new THREE.TorusGeometry(.43, .14, 10, 24),
      rubber,
      -6.55, .18 + i * .27, 5.55
    );

    tire.rotation.x = Math.PI / 2;
  }

  // SAĞ DUVAR ÇALIŞMA TEZGÂHI
  box(4.8, .18, 1.15, wood, 5.45, 1.18, -5.75);

  for (const x of [3.3, 7.6]) {
    box(.15, 1.1, .95, metal, x, .58, -5.75);
  }

  box(4.6, .12, 1.05, woodDark, 5.45, 1.05, -5.75);

  // ALETLER
  box(1.05, .55, .62, red, 4.0, 1.55, -5.75);
  box(.78, .38, .55, metal, 6.0, 1.48, -5.75);

  // TAKIM PANOSU
  box(3.8, 1.45, .12, woodDark, 5.55, 3.0, -7.72);

  for (let i = 0; i < 8; i++) {
    box(
      .055,
      .58 + (i % 3) * .12,
      .07,
      dirtyWhite,
      4.0 + i * .42,
      3.0,
      -7.62,
      grp,
      0, 0,
      (i % 2 ? .08 : -.08)
    );
  }

  // METAL SERVİS DOLABI
  box(1.15, 2.25, .85, metal, 8.0, 1.13, -2.7);
  box(1.0, .07, .08, red, 8.0, 1.65, -2.22);
  box(.08, .08, .08, yellow, 8.35, 1.2, -2.20);

  // AHŞAP KASALAR
  const crate = (x, z, s = 1) => {
    box(1.0 * s, .82 * s, .88 * s, woodDark, x, .41 * s, z);

    for (const y of [.14, .4, .66]) {
      box(1.04 * s, .045 * s, .92 * s, wood, x, y * s, z);
    }

    box(.07 * s, .86 * s, .92 * s, rusty, x - .46 * s, .41 * s, z);
  };

  crate(7.0, 5.65, 1);
  crate(5.9, 6.15, .82);
  crate(-5.8, 6.35, .9);

  // VARİLLER
  for (const [x, z, c] of [
    [-7.25, -5.5, 0x78372b],
    [7.35, -.9, 0x52645b],
    [7.0, 3.8, 0x94713b]
  ]) {
    cylinder(.42, .42, 1.12, mat(c, .86, .15), x, .56, z);

    for (const y of [.2, .88]) {
      add(
        new THREE.TorusGeometry(.42, .025, 6, 20),
        rusty,
        x, y, z
      );
    }
  }

  // MOTOSİKLET PARK PLATFORMU
  box(3.25, .09, 1.65, yellow, 0, .055, 1.2);
  box(2.95, .035, 1.38, metal, 0, .115, 1.2);

  box(3.0, .018, .045, red, 0, .14, .52);
  box(3.0, .018, .045, red, 0, .14, 1.88);

  // ZEMİN YAĞ LEKELERİ
  const stainMat = new THREE.MeshBasicMaterial({
    color: 0x171817,
    transparent: true,
    opacity: .24,
    depthWrite: false
  });

  for (let i = 0; i < 18; i++) {
    const stain = add(
      new THREE.CircleGeometry(.22 + (i % 4) * .11, 16),
      stainMat,
      -6.5 + (i * 1.31) % 13,
      .014,
      -6.0 + (i * 1.73) % 12,
      grp,
      -Math.PI / 2
    );

    stain.scale.set(1.8, .62, 1);
  }

  // LASTİK SÜRTÜNME İZLERİ
  const markMat = new THREE.MeshBasicMaterial({
    color: 0x242321,
    transparent: true,
    opacity: .35,
    depthWrite: false
  });

  for (let i = 0; i < 5; i++) {
    add(
      new THREE.PlaneGeometry(.13, 2.2 + i * .22),
      markMat,
      -1.7 + i * .13,
      .018,
      4.0,
      grp,
      -Math.PI / 2,
      0,
      -.08
    );
  }

  // GARAJ IŞIKLARI
  const warm = new THREE.PointLight(0xffc58c, 0, 24, 1.7);
  warm.position.set(-1.5, 4.7, 2.0);
  grp.add(warm);

  const redFill = new THREE.PointLight(0xff343b, 0, 15, 1.8);
  redFill.position.set(0, 3.2, -5.8);
  grp.add(redFill);

  const frontFill = new THREE.PointLight(0xffdfb7, 0, 20, 1.7);
  frontFill.position.set(2.5, 4.2, 6.0);
  grp.add(frontFill);

  const sideFill = new THREE.PointLight(0xffa66e, 0, 14, 1.8);
  sideFill.position.set(-7.0, 3.0, 1.5);
  grp.add(sideFill);

  // SANAYİ LAMBALARI
  for (const [x, z] of [
    [-5.5, -4.8],
    [0, -4.8],
    [5.5, -4.8],
    [-4.5, 1.8],
    [4.5, 1.8]
  ]) {
    box(.72, .09, .28, metal, x, 5.72, z);
    box(.56, .035, .18, lampMat, x, 5.65, z);
  }

  // MOTRIX NEON ÇİZGİLERİ
  box(10.0, .055, .08, neonMat, 0, 5.55, -7.62);
  box(10.0, .055, .08, neonMat, 0, 1.58, -7.62);

  return {
    grp,
    refl: null,

    set(value) {
      const on = !!value;
      grp.visible = on;

      warm.intensity = on ? 1.0 : 0;
      redFill.intensity = on ? .52 : 0;
      frontFill.intensity = on ? .8 : 0;
      sideFill.intensity = on ? .42 : 0;
    },

    update() {}
  };
})();

// SÜRÜCÜ POZU: Oyunun kendi poseRider fonksiyonu kullanılır.
// Bu dosyada poseRider ezilmez.

// GARAJ KAMERA KONTROLLERİ
// Sol tık + sürükle: kamera döndürme.
// Fare tekerleği: yakınlaştırma / uzaklaştırma.
let gDist = 1, gDrag = null, gPause = 0, gWas = false;

const garageCanvas = document.getElementById('c');

if (garageCanvas) {
  garageCanvas.addEventListener('pointerdown', e => {
    if (!garage.grp.visible || e.button !== 0) return;

    const adminPanel = document.querySelector('#s-admin');
    if (adminPanel && adminPanel.classList.contains('on')) return;

    gDrag = {
      x: e.clientX,
      pointerId: e.pointerId
    };

    if (garageCanvas.setPointerCapture) {
      garageCanvas.setPointerCapture(e.pointerId);
    }

    e.preventDefault();
  });

  garageCanvas.addEventListener('pointermove', e => {
    if (!gDrag || !garage.grp.visible) return;

    const dx = e.clientX - gDrag.x;

    orbit -= dx * .006;
    gDrag.x = e.clientX;
    gPause = performance.now() + 2500;
  });

  const stopGarageDrag = e => {
    if (!gDrag) return;
    if (e && gDrag.pointerId !== e.pointerId) return;
    gDrag = null;
  };

  garageCanvas.addEventListener('pointerup', stopGarageDrag);
  garageCanvas.addEventListener('pointercancel', stopGarageDrag);
  garageCanvas.addEventListener('lostpointercapture', stopGarageDrag);

  garageCanvas.addEventListener('wheel', e => {
    if (!garage.grp.visible) return;

    const zoomStep = e.deltaY > 0 ? 1.09 : .91;

    gDist = Math.max(
      .55,
      Math.min(1.8, gDist * zoomStep)
    );

    e.preventDefault();
  }, { passive: false });
}
