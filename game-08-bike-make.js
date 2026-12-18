'use strict';
/* game-08-bike-make.js — Sürücü renkleri ve makeBike() (Düzeltilmiş şişme yelek, kapüşon ve oturuş/fizik) */
const STEER_AXIS = new THREE.Vector3(0, Math.cos(.405), -Math.sin(.405));
const riderColors = () => ({ j: cfg.jacket, h: cfg.helmet, p: cfg.pants });

function setRiderColors(b, rc) {
  if (!rc) return;
  if (rc.j) {
    b.jm.color.set(rc.j);
    if (b.teeMat) b.teeMat.color.set(rc.j);
  }
  if (rc.h) {
    b.hm.color.set(rc.h);
    setHelmetAccent(b, rc.h);
  }
  if (rc.p) {
    b.pm.color.set(rc.p);
    if (b.pantsMat) b.pantsMat.color.set(rc.p);
    if (b.pantsMat2) b.pantsMat2.color.set(rc.p);
  }
}

function makeBike(color, name, rc) {
  rc = Object.assign({ j: '#ffffff', h: '#f2f2f2', p: '#ffffff' }, rc || {});
  const paint = mat(color);

  const teeTex = makeHoodieTexture(612);
  const pantsTex = makeJeansTexture(824, 'thigh');
  const pantsTex2 = makeJeansTexture(931, 'shin');
  const pufferTex = makePufferTexture(404);
  const shoeTex = makeJordanShoeTexture(707);

  // Kırmızı kapüşonlu/fermuarlı üst materyali
  const teeMat = new THREE.MeshStandardMaterial({
    map: teeTex,
    color: new THREE.Color('#ffffff'),
    roughness: 0.86,
    metalness: 0.02,
    side: THREE.DoubleSide,
    envMap: ENV,
    envMapIntensity: 0.35
  });

  // Kırmızı eşofman/jogger materyalleri
  const pantsMat = new THREE.MeshStandardMaterial({
    map: pantsTex,
    color: new THREE.Color('#ffffff'),
    roughness: 0.82,
    metalness: 0.02,
    envMap: ENV,
    envMapIntensity: 0.35
  });
  const pantsMat2 = new THREE.MeshStandardMaterial({
    map: pantsTex2,
    color: new THREE.Color('#ffffff'),
    roughness: 0.84,
    metalness: 0.02,
    envMap: ENV,
    envMapIntensity: 0.32
  });

  // Siyah şişme yelek: aşırı parlaklık/yay çıkıntısı yerine mat-yarı parlak kapitone doku
  const pufferMat = new THREE.MeshStandardMaterial({
    map: pufferTex,
    color: 0x16181e,
    roughness: 0.48,
    metalness: 0.08,
    envMap: ENV,
    envMapIntensity: 0.55
  });

  // Siyah balaclava / kar maskesi materyali
  const balaclavaMat = new THREE.MeshStandardMaterial({
    color: 0x0b0c0f,
    roughness: 0.92,
    metalness: 0.0,
    envMap: ENV,
    envMapIntensity: 0.22
  });

  // Siyah-kırmızı ayakkabı ve çanta materyalleri
  const shoeMat = new THREE.MeshStandardMaterial({
    map: shoeTex,
    color: 0xffffff,
    roughness: 0.58,
    metalness: 0.05,
    envMap: ENV,
    envMapIntensity: 0.4
  });
  const bagMat = new THREE.MeshStandardMaterial({
    color: 0x101216,
    roughness: 0.45,
    metalness: 0.08,
    envMap: ENV,
    envMapIntensity: 0.45
  });
  const strapMat = new THREE.MeshStandardMaterial({
    color: 0x181a20,
    roughness: 0.8,
    metalness: 0.08,
    envMap: ENV,
    envMapIntensity: 0.25
  });
  const chromeBuckleMat = new THREE.MeshStandardMaterial({
    color: 0xc8d0dc,
    roughness: 0.28,
    metalness: 0.85,
    envMap: ENV,
    envMapIntensity: 0.9
  });

  const helmet = new THREE.MeshPhysicalMaterial({
    color: rc.h,
    roughness: 0.24,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMap: ENV,
    envMapIntensity: 1.35
  });

  const root = new THREE.Group(), lean = new THREE.Group(), pivot = new THREE.Group(), procedural = [];
  root.rotation.order = 'YXZ'; const front = new THREE.Group(); front.position.set(0, 0, 1.35); procedural.push(front);
  pivot.position.y = 0.35; root.add(lean); lean.add(pivot);
  const add = (geo, m, x, y, z, rx = 0, parent = pivot) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.x = rx; o.castShadow = true; parent.add(o); if (parent === pivot) procedural.push(o); return o; };
  const wheel = z => {
    const w = new THREE.Group(); w.position.set(0, 0, z);
    const t = new THREE.Mesh(new THREE.TorusGeometry(.27, .08, 8, 20), darkM); t.rotation.y = Math.PI / 2; t.castShadow = true; w.add(t);
    w.add(new THREE.Mesh(new THREE.BoxGeometry(.04, .52, .04), metalM), new THREE.Mesh(new THREE.BoxGeometry(.04, .04, .52), metalM));
    (z > 1 ? front : pivot).add(w); if (z <= 1) procedural.push(w); if (z > 1) w.position.z = 0; return w;
  };
  pivot.add(front);
  const rw = wheel(0), fw = wheel(1.35);
  add(new THREE.BoxGeometry(.18, .2, 1.0), paint, 0, .28, .55);
  add(new THREE.BoxGeometry(.34, .34, .42), darkM, 0, .1, .62);
  add(new THREE.BoxGeometry(.3, .22, .5), paint, 0, .52, .78);
  add(new THREE.BoxGeometry(.28, .1, .65), darkM, 0, .42, .2);
  add(new THREE.BoxGeometry(.12, .05, .6), darkM, 0, .3, -.3);
  add(new THREE.CylinderGeometry(.05, .05, .7, 6).rotateX(Math.PI / 2), metalM, .22, .02, .15);
  for (const sx of [-.09, .09]) add(new THREE.CylinderGeometry(.035, .035, .76, 6), metalM, sx, .35, 1.2 - 1.35, -.405, front);
  add(new THREE.SphereGeometry(.11, 8, 6), mat(0xfff1b8), 0, .66, 1.22 - 1.35, 0, front);
  const bar = new THREE.Group(); bar.position.set(0, .78, 1.05 - 1.35); front.add(bar);
  add(new THREE.BoxGeometry(.72, .05, .05), darkM, 0, 0, 0, 0, bar);
  add(new THREE.BoxGeometry(.16, .07, .1), darkM, 0, .06, .05, 0, bar);
  for (const sx of [-1, 1]) { add(new THREE.BoxGeometry(.02, .12, .02), metalM, sx * .3, .08, 0, 0, bar); add(new THREE.BoxGeometry(.13, .08, .015), darkM, sx * .34, .17, 0, 0, bar); }
  const gripM = stdM(0x0b0c0e, .9, 0, .1), grips = [-1, 1].map(sx => { add(new THREE.CylinderGeometry(.022, .022, .15, 12).rotateZ(Math.PI / 2), gripM, sx * .3, 0, 0, 0, bar); add(new THREE.BoxGeometry(.012, .014, .11), metalM, sx * .27, .0, .08, 0, bar); const o = new THREE.Object3D(); o.position.set(sx * .3, 0, 0); bar.add(o); return o; });

  /* --- KARAKTER İSKELETİ VE GÖRÜNÜMÜ --- */
  const rider = new THREE.Group();
  rider.name = 'grau2_character';
  pivot.add(rider);

  const skinM = new THREE.MeshStandardMaterial({
    color: 0xa66b47,
    roughness: 0.56,
    metalness: 0.02,
    envMap: ENV,
    envMapIntensity: 0.35
  });
  const glove = skinM;
  const cuffDark = stdM(0x14161b, 0.85, 0.05, 0.25);
  const soleM = stdM(0x141518, 0.72, 0.05, 0.25);
  const shoeRed = stdM(0xc81d25, 0.52, 0.08, 0.4);

  const mk = (parent, geo, m, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = true;
    parent.add(o);
    return o;
  };
  const cyl = (parent, rT, rB, len, m, x, y, z) => mk(parent, new THREE.CylinderGeometry(rT, rB, len, 22), m, x, y, z);
  const ball = (parent, r, m, x, y, z, sx = 1, sy = 1, sz = 1) => {
    const o = mk(parent, new THREE.SphereGeometry(r, 24, 18), m, x, y, z);
    o.scale.set(sx, sy, sz);
    return o;
  };
  const cap = (parent, rT, rB, len, m, x, y, z) => mk(parent, capsuleGeo(rT, rB, len, 22), m, x, y, z);

  /* Kalça / bel birleşimi (daha doğal sele oturuşu) */
  ball(rider, 0.165, pantsMat, 0, 0.50, 0.08, 1.18, 0.78, 1.08);
  const waistBand = mk(rider, new THREE.TorusGeometry(0.172, 0.014, 10, 28), pantsMat, 0, 0.54, 0.10);
  waistBand.rotation.x = Math.PI / 2;
  waistBand.scale.set(1.14, 0.84, 1);

  /* Gövde: daha dengeli öne eğim */
  const torso = new THREE.Group();
  torso.position.set(0, 0.82, 0.22);
  torso.rotation.x = 0.34;
  rider.add(torso);

  /* İç kırmızı kapüşonlu gövde */
  const body = mk(
    torso,
    new THREE.LatheGeometry([
      [0.001, -0.30],
      [0.168, -0.28],
      [0.176, -0.18],
      [0.184, -0.05],
      [0.198, 0.08],
      [0.205, 0.17],
      [0.184, 0.24],
      [0.102, 0.285],
      [0.001, 0.296]
    ].map(p => new THREE.Vector2(p[0], p[1])), 36),
    teeMat
  );
  body.scale.set(1.12, 1, 0.72);

  /* Siyah şişme yelek: gövdeye sıkı oturan, abartısız kavisli katman */
  const vestBody = mk(
    torso,
    new THREE.LatheGeometry([
      [0.001, -0.26],
      [0.175, -0.24],
      [0.184, -0.14],
      [0.192, -0.02],
      [0.205, 0.09],
      [0.212, 0.17],
      [0.190, 0.238],
      [0.106, 0.278],
      [0.001, 0.286]
    ].map(p => new THREE.Vector2(p[0], p[1])), 36),
    pufferMat
  );
  vestBody.scale.set(1.15, 1, 0.77);

  /* İnce, gövdeye gömülü kapitone çizgi halkaları (halka gibi dışarı taşmaz) */
  for (let i = 0; i < 5; i++) {
    const yy = -0.19 + i * 0.085;
    const rad = 0.180 + Math.sin((i / 4) * Math.PI) * 0.022;
    const stitch = mk(torso, new THREE.TorusGeometry(rad, 0.006, 8, 32), pufferMat, 0, yy, 0.002);
    stitch.rotation.x = Math.PI / 2;
    stitch.scale.set(1.15, 0.78, 1);
  }

  /* Ön fermuar çizgisi */
  const zipLine = mk(torso, new THREE.BoxGeometry(0.01, 0.50, 0.008), strapMat, 0, -0.01, 0.165);

  /* Çapraz askı ve omuz/yan çanta (gövdeye paralel ve düzenli) */
  const strapLine = mk(torso, new THREE.CylinderGeometry(0.014, 0.014, 0.56, 10), strapMat, -0.02, -0.02, 0.11);
  strapLine.rotation.set(0.18, 0.12, -0.52);

  const buckle = mk(torso, new THREE.BoxGeometry(0.028, 0.036, 0.016), chromeBuckleMat, -0.09, 0.09, 0.155);
  buckle.rotation.set(0.1, -0.2, -0.52);

  const bagGroup = new THREE.Group();
  bagGroup.position.set(-0.17, -0.14, 0.11);
  bagGroup.rotation.set(0.15, -0.35, -0.2);
  torso.add(bagGroup);

  const bagBody = mk(bagGroup, capsuleGeo(0.062, 0.062, 0.075, 16), bagMat, 0, 0, 0);
  bagBody.rotation.z = Math.PI / 2;
  bagBody.scale.set(1.0, 1.05, 0.55);

  const bagClasp = mk(bagGroup, new THREE.BoxGeometry(0.028, 0.05, 0.02), chromeBuckleMat, 0, -0.005, 0.036);

  /* Boyun */
  cyl(torso, 0.058, 0.068, 0.14, balaclavaMat, 0, 0.33, 0.01);

  /* Baş grubu: biraz daha dengeli konum */
  const head = new THREE.Group();
  head.position.set(0, 1.24, 0.42);
  rider.add(head);

  const faceNode = attachHumanFace(head, skinM);
  const maskShell = mk(
    head,
    new THREE.SphereGeometry(0.126, 28, 20),
    balaclavaMat,
    0, 0.005, 0.045
  );
  maskShell.scale.set(0.92, 1.12, 1.06);
  maskShell.visible = false;

  // Balaclava üst, alt ve arka kısımları
  const maskCrown = mk(head, new THREE.SphereGeometry(0.126, 28, 18, 0, Math.PI * 2, 0, 1.46), balaclavaMat, 0, 0.005, 0.045);
  maskCrown.scale.set(0.92, 1.12, 1.06);

  const maskLower = mk(head, new THREE.SphereGeometry(0.124, 28, 18, 0, Math.PI * 2, 1.84, 1.3), balaclavaMat, 0, 0.002, 0.045);
  maskLower.scale.set(0.92, 1.12, 1.06);

  const maskBack = mk(head, new THREE.SphereGeometry(0.127, 24, 18, Math.PI * 0.65, Math.PI * 0.7, 0.45, 2.2), balaclavaMat, 0, 0.004, 0.045);
  maskBack.scale.set(0.93, 1.12, 1.07);

  const helmAcc = stdM(0xf4f4f4, 0.35, 0.1, 0.6);
  const helmetGroup = new THREE.Group();
  helmetGroup.name = 'grau2_helmet';
  buildHelmet(helmetGroup, helmet, helmAcc);
  head.add(helmetGroup);

  /* Kapüşon: dikey çıkıntı yapmadan kafanın arkasına/üstüne yumuşak oturan form */
  const hoodUp = new THREE.Group();
  hoodUp.name = 'grau2_hood_up';
  head.add(hoodUp);
  {
    const hoodCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.136, 28, 20),
      teeMat
    );
    hoodCap.scale.set(1.02, 1.02, 1.05);
    hoodCap.position.set(0, 0.015, -0.018);
    hoodCap.castShadow = true;
    hoodUp.add(hoodCap);
  }

  const hoodDown = new THREE.Group();
  hoodDown.name = 'grau2_hood_down';
  head.add(hoodDown);
  {
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.095, 20, 16), teeMat);
    hd.scale.set(1.32, 0.65, 0.78);
    hd.position.set(0, -0.125, -0.075);
    hd.castShadow = true;
    hoodDown.add(hd);
  }
  helmetGroup.visible = !!cfg.helm; hoodUp.visible = !cfg.helm; hoodDown.visible = !!cfg.helm;

  const arms = [], legs = [], handRigs = [];
  let finger = null;

  for (const sx of [-1, 1]) {
    /* KOL: omuz ve dirsek açıları daha doğal */
    const sh = new THREE.Group();
    sh.position.set(sx * 0.26, 1.01, 0.31);
    rider.add(sh);

    ball(sh, 0.092, teeMat, 0, 0.005, 0, 1.0, 0.98, 1.0);
    cap(sh, 0.09, 0.08, 0.21, teeMat, 0, -0.155, 0);

    const el = new THREE.Group();
    el.position.set(0, -0.30, 0);
    sh.add(el);

    ball(el, 0.075, teeMat, 0, 0.005, 0, 0.96, 1.0, 0.96);
    cap(el, 0.076, 0.06, 0.195, teeMat, 0, -0.135, 0);
    cyl(el, 0.05, 0.048, 0.058, cuffDark, 0, -0.255, 0);

    const hr = buildHandWithFingers(el, sx, skinM, glove);
    hr.handGroup.position.set(0, -0.275, 0);
    hr.handGroup.scale.setScalar(1.04);
    handRigs.push(hr);

    sh.rotation.x = -0.82;
    el.rotation.x = -0.52;
    arms.push({ sh, el, hr });

    if (sx === -1) {
      finger = hr.middleEmoteNode;
    }

    /* BACAK: daha rahat diz kıvrımı ve ayak yerleşimi */
    const leg = new THREE.Group();
    leg.position.set(sx * 0.155, 0.48, 0.10);
    rider.add(leg);

    ball(leg, 0.092, pantsMat, 0, 0.005, 0, 1.0, 0.96, 1.0);
    cap(leg, 0.096, 0.07, 0.31, pantsMat, 0, -0.225, 0);

    const shin = new THREE.Group();
    shin.position.set(0, -0.45, 0);
    shin.rotation.x = 1.65;
    leg.add(shin);

    ball(shin, 0.07, pantsMat2, 0, 0.005, 0, 0.96, 1.0, 0.96);
    cap(shin, 0.068, 0.056, 0.265, pantsMat2, 0, -0.205, 0);
    cyl(shin, 0.058, 0.064, 0.09, pantsMat2, 0, -0.37, 0);

    const foot = new THREE.Group();
    foot.position.set(0, -0.43, 0);
    shin.add(foot);

    /* Siyah-kırmızı ayakkabı */
    ball(foot, 0.062, shoeMat, 0, -0.02, 0.022, 0.98, 0.82, 1.44);
    const upperShoe = mk(foot, new THREE.BoxGeometry(0.10, 0.076, 0.225), shoeMat, 0, -0.03, 0.068);
    upperShoe.rotation.x = 0.03;
    mk(foot, new THREE.BoxGeometry(0.108, 0.026, 0.248), shoeRed, 0, -0.068, 0.07);
    mk(foot, new THREE.BoxGeometry(0.11, 0.015, 0.252), soleM, 0, -0.082, 0.07);
    ball(foot, 0.048, shoeMat, 0, -0.034, 0.148, 1.0, 0.62, 1.02);

    legs.push({ leg, shin, foot });
  }

  let tagSprite = null;
  if (name) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64;
    const g = c.getContext('2d'); g.font = '700 30px sans-serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(10,14,22,.7)'; g.fillRect(0, 8, 256, 48);
    g.fillStyle = '#fff'; g.fillText(name, 128, 42);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthWrite: false }));
    sp.scale.set(3.2, .8, 1); sp.position.set(0, 2.5, 0); root.add(sp); tagSprite = sp;
  }
  scene.add(root);
  const obj = { root, lean, pivot, fw, rw, bar, rider, torso, head, faceNode, helmetGroup, arms, legs, handRigs, finger, grips, pGrips: grips, ha: helmAcc, paints: [paint], jm: teeMat, teeMat, hm: helmet, pm: pantsMat, pantsMat, pantsMat2, hoodUp, hoodDown, front, steerG: null, steerAx: null, fallen: false, onFoot: false, tag: tagSprite, color, procedural, custom: null, pfw: fw, prw: rw, customPaints: [], riderY: 0, riderZ: 0, wheelR: .34, spinDir: 1 };
  attachCustom(obj);
  setHelmetAccent(obj, rc.h);
  return obj;
}