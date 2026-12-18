/* ============================================================================
   MOTRIX HIGHWAY  v3.0  —  Gece Otobanı & Gişeler (Dümdüz Geniş Otoyol)
   API      : MXCity.build(scene) -> { surfaceH, surfaceType, colliders, nearColliders,
              baseH, inTunnel, inRiver, inGarage, bounds, spawns, update(px,pz), ... }
   Ölçek    : 1 birim = 1 metre. X doğu, Z güney, Y yukarı.
   ========================================================================== */
(function () {
'use strict';

const T = THREE;
const rng = s => () => {
  s |= 0; s = s + 0x6D2B79F5 | 0;
  let t = Math.imul(s ^ s >>> 15, 1 | s);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};

function build(scene, opts) {
  /* =========================================================================
     0. GECE ATMOSFERİ VE GÖKYÜZÜ
     ========================================================================= */
  scene.background = new T.Color(0x060a14);
  scene.fog = new T.FogExp2(0x060a14, 0.0014);

  // Gece ortam ışığı + hafif ay ışığı
  scene.add(new T.HemisphereLight(0x1b2b4a, 0x070a10, 0.45));
  const moon = new T.DirectionalLight(0x6e8ec9, 0.35);
  moon.position.set(-200, 320, 150);
  scene.add(moon);

  const R = rng(2026);
  const rr = (a, b) => a + (b - a) * R();

  const colliders = [];
  const solid = (x0, x1, z0, z1, top, y0 = -99) => colliders.push({ x0, x1, z0, z1, top, y0 });
  const solidC = (cx, cz, w, d, top, y0 = -99) => solid(cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2, top, y0);

  const world = new T.Group();
  world.name = 'MOTRIX_NIGHT_HIGHWAY';
  scene.add(world);

  const D = {
    highway: { base: new T.Group(), near: new T.Group(), x0: -2500, x1: 2500, z0: -2500, z1: 2500, nd: 1500 }
  };
  world.add(D.highway.base);
  world.add(D.highway.near);

  /* ---------- Canvas Dokuları ---------- */
  const ctex = (sz, fn) => {
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const g = c.getContext('2d'); fn(g, sz);
    const t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4;
    if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace;
    return t;
  };
  const noise = (g, s, n, col, sz = 2) => {
    g.fillStyle = col;
    for (let i = 0; i < n; i++) g.fillRect(R() * s, R() * s, sz, sz);
  };

  // Koyu gece asfaltı
  const texAsphalt = ctex(256, (g, s) => {
    g.fillStyle = '#1c1f26'; g.fillRect(0, 0, s, s);
    noise(g, s, 900, 'rgba(255,255,255,.04)');
    noise(g, s, 900, 'rgba(0,0,0,.22)');
  });
  texAsphalt.repeat.set(8, 220);

  // Gece koyu zemin dokusu
  const texGround = ctex(128, (g, s) => {
    g.fillStyle = '#0e1712'; g.fillRect(0, 0, s, s);
    noise(g, s, 400, 'rgba(25,45,30,.35)', 3);
    noise(g, s, 300, 'rgba(5,10,8,.45)', 3);
  });
  texGround.repeat.set(160, 160);

  // Gişe üstü "HGS / OGS" tabela dokusu
  const makeSignTex = (text, bgCol, textCol) => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = bgCol; g.fillRect(0, 0, 256, 128);
    g.strokeStyle = '#ffffff'; g.lineWidth = 8; g.strokeRect(8, 8, 240, 112);
    g.fillStyle = textCol; g.font = 'bold 54px sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 128, 66);
    const t = new T.CanvasTexture(c);
    if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace;
    return t;
  };

  const lam = (c, o) => new T.MeshLambertMaterial(Object.assign({ color: c }, o || {}));
  const bas = (c, o) => new T.MeshBasicMaterial(Object.assign({ color: c }, o || {}));

  const M = {
    ground: lam(0xffffff, { map: texGround }),
    asphalt: lam(0xffffff, { map: texAsphalt, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    concrete: lam(0x6b7280),
    barrier: lam(0x4b5563),
    canopy: lam(0x1e3a8a),      // Mavi otoban gişe çatısı
    canopyTrim: bas(0x38bdf8),  // Parlayan neon mavi şerit
    white: bas(0xe5e7eb, { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
    yellow: bas(0xfbbf24, { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
    lampBulb: bas(0xffdfa0),
    redLight: bas(0xff2a2a),
    greenLight: bas(0x22ff55),
    glass: bas(0x93c5fd)
  };

  /* ---------- Dev Otoban Ölçüleri ---------- */
  const Z_MIN = -2200, Z_MAX = 2200; // Toplam 4.4 km dümdüz otoban!
  const LANE_W = 16;                 // Her yön 16m (4 geniş şerit)
  const MEDIAN_W = 3.0;              // Orta refüj genişliği
  const ROAD_W = LANE_W * 2 + MEDIAN_W; // Toplam 35 metre genişlik

  const TOLL_Z = 0;                  // Gişeler haritanın tam ortasında (Z = 0)
  const TOLL_PLAZA_LEN = 180;        // Gişelere yaklaşırken genişleyen meydan uzunluğu
  const PLAZA_W = 54;                // Gişe meydanı toplam genişliği

  /* =========================================================================
     1. GECE YILDIZLARI & ZEMİN
     ========================================================================= */
  const starGeo = new T.BufferGeometry();
  const starPos = new Float32Array(1200 * 3);
  for (let i = 0; i < 1200; i++) {
    starPos[i * 3] = rr(-2400, 2400);
    starPos[i * 3 + 1] = rr(220, 900);
    starPos[i * 3 + 2] = rr(-2400, 2400);
  }
  starGeo.setAttribute('position', new T.BufferAttribute(starPos, 3));
  D.highway.base.add(new T.Points(starGeo, new T.PointsMaterial({ color: 0xffffff, size: 2.2, fog: false })));

  const ground = new T.Mesh(new T.PlaneGeometry(5000, 5000), M.ground);
  ground.rotation.x = -Math.PI / 2;
  D.highway.base.add(ground);

  /* =========================================================================
     2. DÜMDÜZ KOCAMAN OTOBAN + GİŞE MEYDANI ASFALTI
     ========================================================================= */
  // Ana dümdüz otoban gövdesi
  const roadMesh = new T.Mesh(new T.PlaneGeometry(ROAD_W, Z_MAX - Z_MIN), M.asphalt);
  roadMesh.rotation.x = -Math.PI / 2;
  roadMesh.position.set(0, 0.05, 0);
  D.highway.base.add(roadMesh);

  // Gişe bölgesi genişlemiş asfalt meydanı (Z: -90 .. +90 arası)
  const plazaMesh = new T.Mesh(new T.PlaneGeometry(PLAZA_W, TOLL_PLAZA_LEN), M.asphalt);
  plazaMesh.rotation.x = -Math.PI / 2;
  plazaMesh.position.set(0, 0.052, TOLL_Z);
  D.highway.base.add(plazaMesh);

  // Orta Refüj (Gişe adalarının tam ortasında kesintisiz devam eder)
  const median = new T.Mesh(new T.BoxGeometry(MEDIAN_W * 0.6, 0.95, Z_MAX - Z_MIN), M.barrier);
  median.position.set(0, 0.475, 0);
  D.highway.base.add(median);
  solid(-MEDIAN_W * 0.3, MEDIAN_W * 0.3, Z_MIN, Z_MAX, 1.2, 0);

  // Dış Bariyerler (Sol ve Sağ - Gişe meydanı kısmında dışa açılır)
  for (const sx of [-1, 1]) {
    const bx = sx * (ROAD_W / 2 + 0.4);
    // Kuzey bölümü
    const barN = new T.Mesh(new T.BoxGeometry(0.6, 0.9, Math.abs(Z_MIN) - TOLL_PLAZA_LEN / 2), M.barrier);
    barN.position.set(bx, 0.45, (Z_MIN - TOLL_PLAZA_LEN / 2) / 2);
    D.highway.base.add(barN);
    solid(bx - 0.3, bx + 0.3, Z_MIN, -TOLL_PLAZA_LEN / 2, 1.2, 0);

    // Güney bölümü
    const barS = new T.Mesh(new T.BoxGeometry(0.6, 0.9, Z_MAX - TOLL_PLAZA_LEN / 2), M.barrier);
    barS.position.set(bx, 0.45, (Z_MAX + TOLL_PLAZA_LEN / 2) / 2);
    D.highway.base.add(barS);
    solid(bx - 0.3, bx + 0.3, TOLL_PLAZA_LEN / 2, Z_MAX, 1.2, 0);

    // Gişe meydanı dış bariyerleri
    const pbx = sx * (PLAZA_W / 2 + 0.4);
    const barP = new T.Mesh(new T.BoxGeometry(0.7, 1.1, TOLL_PLAZA_LEN), M.barrier);
    barP.position.set(pbx, 0.55, TOLL_Z);
    D.highway.base.add(barP);
    solid(pbx - 0.35, pbx + 0.35, -TOLL_PLAZA_LEN / 2, TOLL_PLAZA_LEN / 2, 1.3, 0);
  }

  // Sürekli Kenar Çizgileri (Sarı iç şerit + Beyaz dış emniyet şeridi)
  for (const sx of [-1, 1]) {
    const innerLine = new T.Mesh(new T.PlaneGeometry(0.25, Z_MAX - Z_MIN), M.yellow);
    innerLine.rotation.x = -Math.PI / 2;
    innerLine.position.set(sx * (MEDIAN_W / 2 + 0.45), 0.07, 0);
    D.highway.base.add(innerLine);

    const outerLine = new T.Mesh(new T.PlaneGeometry(0.28, Z_MAX - Z_MIN), M.white);
    outerLine.rotation.x = -Math.PI / 2;
    outerLine.position.set(sx * (ROAD_W / 2 - 0.8), 0.07, 0);
    D.highway.base.add(outerLine);
  }

  // 4 Şeritli Kesik Yol Çizgileri (Her yönde 3 kesik çizgi)
  const dashGeo = new T.PlaneGeometry(0.22, 5.5);
  dashGeo.rotateX(-Math.PI / 2);
  const dashPositions = [];
  for (let z = Z_MIN + 12; z < Z_MAX - 12; z += 14) {
    if (Math.abs(z - TOLL_Z) < 35) continue; // Gişe tam altında kesik çizgi olmasın
    for (const dir of [-1, 1]) {
      const baseX = dir * (MEDIAN_W / 2);
      for (let lane = 1; lane <= 3; lane++) {
        dashPositions.push([baseX + dir * (lane * (LANE_W / 4)), 0.07, z]);
      }
    }
  }
  const dashInst = new T.InstancedMesh(dashGeo, M.white, dashPositions.length);
  const _o = new T.Object3D();
  dashPositions.forEach((p, i) => {
    _o.position.set(p[0], p[1], p[2]);
    _o.updateMatrix();
    dashInst.setMatrixAt(i, _o.matrix);
  });
  dashInst.instanceMatrix.needsUpdate = true;
  D.highway.base.add(dashInst);

  /* =========================================================================
     3. DEV OTOBAN GİŞELERİ (HGS / OGS PLAZA — Z = 0)
     ========================================================================= */
  const tollGroup = new T.Group();
  D.highway.base.add(tollGroup);

  // Gişe üstü dev çatı (Kanopi)
  const canopy = new T.Mesh(new T.BoxGeometry(PLAZA_W + 4, 2.2, 16), M.canopy);
  canopy.position.set(0, 7.6, TOLL_Z);
  tollGroup.add(canopy);

  // Çatı kenar neon ışık şeritleri (Kuzey ve Güney cephesi)
  for (const sz of [-1, 1]) {
    const trim = new T.Mesh(new T.BoxGeometry(PLAZA_W + 4.2, 0.35, 0.3), M.canopyTrim);
    trim.position.set(0, 7.0, TOLL_Z + sz * 8.05);
    tollGroup.add(trim);
  }

  // Çatıyı tutan kenar ana kolonlar
  for (const sx of [-1, 1]) {
    const col = new T.Mesh(new T.BoxGeometry(2.2, 7.5, 12), M.concrete);
    col.position.set(sx * (PLAZA_W / 2 + 0.5), 3.75, TOLL_Z);
    tollGroup.add(col);
  }

  // Gişe Adaları (Her yönde 4 geçiş koridoru için beton adalar ve kabinler)
  // X koordinatları: Sol taraf geliş (-), Sağ taraf gidiş (+)
  const islandXs = [
    -23.5, -17.5, -11.5, -5.5, // Sol yön adaları
      5.5,  11.5,  17.5, 23.5  // Sağ yön adaları
  ];

  const signHGS = bas(0xffffff, { map: makeSignTex('HGS', '#0284c7', '#ffffff') });
  const signOGS = bas(0xffffff, { map: makeSignTex('OGS', '#16a34a', '#ffffff') });

  islandXs.forEach((ix, idx) => {
    // Beton koruma adası (Çarpışma kutusu dahil!)
    const island = new T.Mesh(new T.BoxGeometry(1.5, 1.15, 26), M.concrete);
    island.position.set(ix, 0.575, TOLL_Z);
    tollGroup.add(island);
    solidC(ix, TOLL_Z, 1.6, 26, 1.4, 0);

    // Ada uçlarında sarı-siyah reflektörlü çarpışma önleyici burunlar
    for (const sz of [-1, 1]) {
      const nose = new T.Mesh(new T.CylinderGeometry(0.65, 0.85, 1.2, 12), M.yellow);
      nose.position.set(ix, 0.6, TOLL_Z + sz * 13.4);
      tollGroup.add(nose);
    }

    // Gişe görevli kabini
    const booth = new T.Mesh(new T.BoxGeometry(1.2, 2.7, 3.6), M.concrete);
    booth.position.set(ix, 2.45, TOLL_Z);
    tollGroup.add(booth);

    // Kabin ışıklı camı
    const windowMesh = new T.Mesh(new T.BoxGeometry(1.26, 1.1, 2.8), M.glass);
    windowMesh.position.set(ix, 2.9, TOLL_Z);
    tollGroup.add(windowMesh);
  });

  // Geçiş koridorlarının tam üstüne HGS / OGS ışıklı tabelaları ve yeşil/kırmızı lambalar
  const laneCenters = [
    -20.5, -14.5, -8.5, -3.2, // Sol yön 4 gişe şeridi
      3.2,   8.5,  14.5, 20.5  // Sağ yön 4 gişe şeridi
  ];

  laneCenters.forEach((lx, i) => {
    const isRightSide = lx > 0;
    const isOpen = (i % 4 !== 0); // En dıştaki 1 şerit kapalı (kırmızı X), diğer 3 şerit açık (yeşil)

    for (const sz of [-1, 1]) {
      // Tabelalar sürücünün baktığı yöne göre yerleştirilir
      const signMat = (i % 2 === 0) ? signHGS : signOGS;
      const signBoard = new T.Mesh(new T.PlaneGeometry(3.2, 1.5), signMat);
      signBoard.position.set(lx, 7.6, TOLL_Z + sz * 8.15);
      if (sz < 0) signBoard.rotation.y = Math.PI;
      tollGroup.add(signBoard);

      // Açık / Kapalı sinyal lambası
      const statusLight = new T.Mesh(
        new T.BoxGeometry(0.9, 0.9, 0.3),
        isOpen ? M.greenLight : M.redLight
      );
      statusLight.position.set(lx, 6.2, TOLL_Z + sz * 8.1);
      tollGroup.add(statusLight);
    }
  });

  // Gişe meydanını aydınlatan güçlü sıcak ışık (Gece parlaması)
  const plazaLight = new T.PointLight(0xffe4b5, 3.5, 130, 1.2);
  plazaLight.position.set(0, 12, TOLL_Z);
  tollGroup.add(plazaLight);

  /* =========================================================================
     4. GECE OTOBAN AYDINLATMA DİREKLERİ (TÜM YOL BOYUNCA)
     ========================================================================= */
  const poleMat = lam(0x374151);
  const poleGeo = new T.CylinderGeometry(0.14, 0.22, 10.5, 6).translate(0, 5.25, 0);
  const armGeo = new T.BoxGeometry(3.2, 0.14, 0.14);
  const bulbGeo = new T.BoxGeometry(1.1, 0.18, 0.45);

  const poleCoords = [];
  for (let z = Z_MIN + 40; z <= Z_MAX - 40; z += 55) {
    if (Math.abs(z - TOLL_Z) < 95) continue; // Gişe meydanında kendi aydınlatması var
    poleCoords.push([-(ROAD_W / 2 + 1.2), z, 1]);
    poleCoords.push([ (ROAD_W / 2 + 1.2), z, -1]);
  }

  const polesInst = new T.InstancedMesh(poleGeo, poleMat, poleCoords.length);
  const armsInst = new T.InstancedMesh(armGeo, poleMat, poleCoords.length);
  const bulbsInst = new T.InstancedMesh(bulbGeo, M.lampBulb, poleCoords.length);

  // Yol üzerinde ışık havuzları (gece atmosferini gerçekçi kılar)
  const poolGeo = new T.PlaneGeometry(18, 26);
  poolGeo.rotateX(-Math.PI / 2);
  const poolTex = ctex(64, (g, s) => {
    const grad = g.createRadialGradient(s / 2, s / 2, 2, s / 2, s / 2, s / 2);
    grad.addColorStop(0, 'rgba(255, 220, 150, 0.22)');
    grad.addColorStop(1, 'rgba(255, 220, 150, 0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, s, s);
  });
  const poolMat = new T.MeshBasicMaterial({
    map: poolTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending
  });
  const poolsInst = new T.InstancedMesh(poolGeo, poolMat, poleCoords.length);

  poleCoords.forEach((p, i) => {
    const [px, pz, dir] = p;
    // Direk
    _o.position.set(px, 0, pz);
    _o.rotation.set(0, 0, 0);
    _o.scale.set(1, 1, 1);
    _o.updateMatrix();
    polesInst.setMatrixAt(i, _o.matrix);

    // Lamba kolu
    _o.position.set(px + dir * 1.4, 10.4, pz);
    _o.updateMatrix();
    armsInst.setMatrixAt(i, _o.matrix);

    // Parlayan ampul
    _o.position.set(px + dir * 2.6, 10.3, pz);
    _o.updateMatrix();
    bulbsInst.setMatrixAt(i, _o.matrix);

    // Asfalt üstü ışık halesi
    _o.position.set(px + dir * 6.5, 0.08, pz);
    _o.updateMatrix();
    poolsInst.setMatrixAt(i, _o.matrix);
  });

  polesInst.instanceMatrix.needsUpdate = true;
  armsInst.instanceMatrix.needsUpdate = true;
  bulbsInst.instanceMatrix.needsUpdate = true;
  poolsInst.instanceMatrix.needsUpdate = true;

  D.highway.base.add(polesInst, armsInst, bulbsInst, poolsInst);

  // Dünya dış sınırları
  solid(-2450, -2440, Z_MIN, Z_MAX, 90);
  solid(2440, 2450, Z_MIN, Z_MAX, 90);
  solid(-2450, 2450, Z_MIN - 10, Z_MIN, 90);
  solid(-2450, 2450, Z_MAX, Z_MAX + 10, 90);

  /* =========================================================================
     5. ÇARPIŞMA VE YÜZEY API'Sİ
     ========================================================================= */
  const inRoadBounds = (x, z) => {
    if (Math.abs(z - TOLL_Z) <= TOLL_PLAZA_LEN / 2) {
      return Math.abs(x) <= PLAZA_W / 2;
    }
    return Math.abs(x) <= ROAD_W / 2 && z >= Z_MIN && z <= Z_MAX;
  };

  const surfaceH = (x, z) => (inRoadBounds(x, z) ? 0.05 : 0);
  const surfaceType = (x, z) => (inRoadBounds(x, z) ? 'asphalt' : 'grass');
  const baseH = (x, z) => surfaceH(x, z);
  const inTunnel = () => false; // Tünel kaldırıldı, tamamen açık dümdüz otoban
  const inRiver = () => false;
  const inGarage = () => false;

  const CELL = 32, grid = new Map(), gk = (i, j) => i * 100003 + j;
  for (const c of colliders) {
    const i0 = Math.floor(c.x0 / CELL), i1 = Math.floor(c.x1 / CELL);
    const j0 = Math.floor(c.z0 / CELL), j1 = Math.floor(c.z1 / CELL);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const k = gk(i, j); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(c);
    }
  }

  function nearColliders(x, z, r = 4) {
    const out = new Set();
    for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) {
      for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) {
        const a = grid.get(gk(i, j)); if (a) for (const c of a) out.add(c);
      }
    }
    return Array.from(out);
  }

  function update(px, pz) {
    D.highway.near.visible = true;
  }

  // Başlangıç noktaları (Gişelere yaklaşacak şekilde ayarlandı)
  const spawns = {
    meetup: { x: 8.5, y: 0.05, z: 320, heading: 0, note: 'Gece Otobanı - Gişelere Yaklaşım (Kuzey)' },
    garageEntrance: { x: 8.5, y: 0.05, z: 320, heading: 0 },
    cbd: { x: -8.5, y: 0.05, z: -320, heading: Math.PI, note: 'Gece Otobanı - Gişelere Yaklaşım (Güney)' },
    favela: { x: 8.5, y: 0.05, z: 900, heading: 0 },
    industrial: { x: -8.5, y: 0.05, z: -900, heading: Math.PI },
    coast: { x: 8.5, y: 0.05, z: 1800, heading: 0 },
    flyover: { x: -8.5, y: 0.05, z: -1800, heading: Math.PI }
  };

  return {
    surfaceH, surfaceType, colliders, nearColliders, baseH,
    inTunnel, inRiver, inGarage, update, spawns,
    bounds: { x0: -2400, x1: 2400, z0: Z_MIN, z1: Z_MAX },
    districts: D, group: world, ring: 0
  };
}

window.MXCity = { build, VERSION: '3.0-night-highway' };
})();