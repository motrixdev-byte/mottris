'use strict';
/* game-06-char-parts.js — Karakter parçaları: yüz, kask, parmaklı el */
function attachHumanFace(headGroup, skinMat) {
  const faceGroup = new THREE.Group();
  faceGroup.name = 'grau2_human_face';
  faceGroup.position.set(0, 0.005, 0.052);
  headGroup.add(faceGroup);

  const faceTex = makeHumanFaceTexture(2026);
  const faceMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    roughness: 0.56,
    metalness: 0.02,
    envMap: ENV,
    envMapIntensity: 0.35
  });

  const craniumGeo = new THREE.SphereGeometry(0.115, 36, 28);
  craniumGeo.scale(0.88, 1.08, 1.04);
  const cranium = new THREE.Mesh(craniumGeo, faceMat);
  cranium.position.set(0, 0.012, 0);
  cranium.castShadow = true;
  faceGroup.add(cranium);

  const jawGeo = new THREE.CylinderGeometry(0.091, 0.055, 0.095, 24);
  jawGeo.scale(0.95, 1.0, 0.92);
  const jaw = new THREE.Mesh(jawGeo, faceMat);
  jaw.position.set(0, -0.072, 0.016);
  jaw.rotation.x = 0.12;
  jaw.castShadow = true;
  faceGroup.add(jaw);

  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.036, 20, 16), faceMat);
  chin.scale.set(1.05, 0.85, 1.15);
  chin.position.set(0, -0.114, 0.036);
  chin.castShadow = true;
  faceGroup.add(chin);

  const browRidge = new THREE.Mesh(new THREE.BoxGeometry(0.124, 0.018, 0.032), faceMat);
  browRidge.position.set(0, 0.036, 0.096);
  browRidge.rotation.x = 0.22;
  faceGroup.add(browRidge);

  const noseBridge = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.044, 0.034), faceMat);
  noseBridge.position.set(0, 0.008, 0.108);
  noseBridge.rotation.x = -0.36;
  noseBridge.castShadow = true;
  faceGroup.add(noseBridge);

  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.017, 16, 14), faceMat);
  noseTip.scale.set(1.1, 0.92, 1.15);
  noseTip.position.set(0, -0.012, 0.122);
  noseTip.castShadow = true;
  faceGroup.add(noseTip);

  const nostrilMat = stdM(0x4a291b, 0.8, 0, 0.1);
  const scleraMat = stdM(0xf5f6f8, 0.25, 0, 0.4);
  const irisMat = stdM(0x5a4636, 0.3, 0, 0.3);
  const pupilMat = stdM(0x050506, 0.2, 0, 0.1);
  const browMat = stdM(0x231712, 0.85, 0, 0.1);

  for (const s of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 10), faceMat);
    wing.scale.set(1.2, 0.75, 1.0);
    wing.position.set(s * 0.015, -0.015, 0.115);
    faceGroup.add(wing);

    const hole = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 8, 8), nostrilMat);
    hole.position.set(s * 0.013, -0.019, 0.121);
    faceGroup.add(hole);

    const eyeEye = new THREE.Group();
    eyeEye.position.set(s * 0.038, 0.016, 0.096);
    eyeEye.rotation.y = s * 0.18;
    faceGroup.add(eyeEye);

    const eyeball = new THREE.Mesh(new THREE.SphereGeometry(0.0145, 18, 14), scleraMat);
    eyeEye.add(eyeball);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 14, 12), irisMat);
    iris.position.set(0, 0, 0.0085);
    eyeEye.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 10, 10), pupilMat);
    pupil.position.set(0, 0, 0.012);
    eyeEye.add(pupil);

    const upperLid = new THREE.Mesh(
      new THREE.SphereGeometry(0.0156, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.48),
      faceMat
    );
    upperLid.rotation.x = -0.22;
    eyeEye.add(upperLid);

    const eyebrow = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.0075, 0.014), browMat);
    eyebrow.position.set(0, 0.024, 0.011);
    eyebrow.rotation.z = -s * 0.11;
    eyebrow.rotation.x = 0.15;
    eyeEye.add(eyebrow);

    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.022, 14, 12), skinMat);
    ear.scale.set(0.42, 1.25, 0.85);
    ear.position.set(s * 0.098, 0.004, -0.005);
    ear.castShadow = true;
    faceGroup.add(ear);
  }

  /* SAÇ: kısa siyah, alında kısa kıvırcık lüleler */
  const hairMat = stdM(0x0a0909, 0.85, 0, 0.1);
  const mkHair = (geo, x, y, z) => { const o = new THREE.Mesh(geo, hairMat); o.position.set(x, y, z); o.castShadow = true; faceGroup.add(o); return o; };
  mkHair(new THREE.SphereGeometry(0.123, 30, 20, 0, Math.PI * 2, 0, 1.12), 0, 0.012, 0).scale.set(0.88, 1.08, 1.04);
  mkHair(new THREE.SphereGeometry(0.123, 30, 20, 3 * Math.PI / 2 - 1.95, 3.9, 1.05, 0.85), 0, 0.012, 0).scale.set(0.88, 1.08, 1.04);
  for (let i = 0; i < 22; i++) {
    const ph = Math.PI / 2 + (i / 21 - 0.5) * 2.5, th = 1.0 + (i % 3) * 0.045 + (Math.abs(i / 21 - 0.5) * 0.25);
    const nx = -Math.cos(ph) * Math.sin(th) * 0.88, ny = Math.cos(th) * 1.08, nz = Math.sin(ph) * Math.sin(th) * 1.04;
    const p = new THREE.Vector3(nx, ny, nz).multiplyScalar(0.123);
    const d = new THREE.Vector3(nx * 0.55, -0.85 - (i % 2) * 0.2, nz * 0.7 + 0.15).normalize();
    const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0105, 0.05 + (i % 3) * 0.008, 6), hairMat);
    tw.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
    tw.position.copy(p).addScaledVector(d, 0.024).add(new THREE.Vector3(0, 0.012, 0));
    faceGroup.add(tw);
  }

  const lipMat = stdM(0x9c5244, 0.48, 0, 0.25);
  const upperLip = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.009, 0.016), lipMat);
  upperLip.position.set(0, -0.052, 0.106);
  upperLip.rotation.x = -0.15;
  faceGroup.add(upperLip);

  const lowerLip = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.011, 0.018), lipMat);
  lowerLip.position.set(0, -0.061, 0.105);
  lowerLip.rotation.x = 0.22;
  faceGroup.add(lowerLip);

  return faceGroup;
}

function buildHelmet(g, hm, ha) {
  const PI = Math.PI;
  const matteCarbon = stdM(0x0a0c0f, 0.52, 0.25, 0.65);
  const glossBlack = new THREE.MeshPhysicalMaterial({
    color: 0x090b0e,
    roughness: 0.16,
    metalness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMap: ENV,
    envMapIntensity: 1.4
  });
  const visorGlass = new THREE.MeshPhysicalMaterial({
    color: 0x0c1622,
    roughness: 0.04,
    metalness: 0.65,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMap: ENV,
    envMapIntensity: 2.1,
    transparent: true,
    opacity: 0.78
  });
  const accentStripe = stdM(0xe03428, 0.34, 0.15, 0.75);
  const hardwareChrome = stdM(0xb8c0ca, 0.24, 0.92, 1.1);
  const linerPad = stdM(0x16191f, 0.88, 0, 0.2);

  g.add(helmetPart(0, PI * 2, 0, PI, 0, hm));
  g.add(helmetPart(0, PI * 2, 2.24, 0.62, -0.008, linerPad));
  g.add(helmetPart(PI / 2 - 1.08, 2.16, 1.04, 0.82, 0.012, glossBlack));
  g.add(helmetPart(PI / 2 - 1.0, 2.0, 1.1, 0.68, 0.022, visorGlass));
  g.add(helmetPart(0, PI * 2, 2.26, 0.56, 0.009, matteCarbon));

  for (const offset of [-0.14, 0.14]) {
    g.add(helmetPart(PI / 2 + offset - 0.03, 0.06, 0.02, 1.02, 0.006, ha));
    g.add(helmetPart(3 * PI / 2 + offset - 0.03, 0.06, 0.02, 1.66, 0.006, ha));
  }
  g.add(helmetPart(PI / 2 - 0.22, 0.44, 0.02, 1.02, 0.005, accentStripe));

  const placeOnShell = (geo, matRef, th, ph, ext, rx = 0, ry = 0, rz = 0) => {
    const dir = helmetDir(th, ph);
    const pt = helmetPt(dir[0], dir[1], dir[2], ext);
    const mesh = new THREE.Mesh(geo, matRef);
    mesh.position.set(pt[0], pt[1], pt[2]);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true;
    g.add(mesh);
    return mesh;
  };

  placeOnShell(new THREE.BoxGeometry(0.088, 0.026, 0.034), matteCarbon, 2.12, PI / 2, 0.008, -0.36);
  placeOnShell(new THREE.BoxGeometry(0.068, 0.012, 0.02), glossBlack, 2.12, PI / 2, 0.016, -0.36);
  placeOnShell(new THREE.BoxGeometry(0.096, 0.014, 0.038), glossBlack, 0.58, PI / 2, 0.008, 0.48);
  placeOnShell(new THREE.BoxGeometry(0.078, 0.012, 0.034), matteCarbon, 0.92, PI / 2, 0.008, 0.32);

  for (const side of [-1, 1]) {
    placeOnShell(new THREE.CylinderGeometry(0.026, 0.026, 0.014, 18).rotateZ(PI / 2), glossBlack, 1.42, PI / 2 + side * 1.04, 0.022);
    placeOnShell(new THREE.CylinderGeometry(0.01, 0.01, 0.018, 12).rotateZ(PI / 2), hardwareChrome, 1.42, PI / 2 + side * 1.04, 0.026);
    placeOnShell(new THREE.BoxGeometry(0.014, 0.04, 0.056), matteCarbon, 1.98, PI / 2 + side * 0.64, 0.012);
  }

  placeOnShell(new THREE.BoxGeometry(0.22, 0.018, 0.085), hm, 0.94, 3 * PI / 2, 0.024, 0.28);
  placeOnShell(new THREE.BoxGeometry(0.205, 0.01, 0.065), matteCarbon, 0.97, 3 * PI / 2, 0.032, 0.28);

  g.children.forEach(child => { child.castShadow = true; });
}

function buildHandWithFingers(parentGroup, sideSign, skinMat, gloveMat) {
  const handGroup = new THREE.Group();
  handGroup.name = sideSign < 0 ? 'right_hand' : 'left_hand';
  parentGroup.add(handGroup);

  const wrist = new THREE.Mesh(capsuleGeo(0.034, 0.03, 0.04, 12), skinMat);
  wrist.position.set(0, -0.02, 0);
  wrist.castShadow = true;
  handGroup.add(wrist);

  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.068, 0.034), skinMat);
  palm.position.set(0, -0.064, 0.004);
  palm.castShadow = true;
  handGroup.add(palm);

  const knuckleTrim = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.016, 0.012), gloveMat);
  knuckleTrim.position.set(0, -0.086, 0.016);
  knuckleTrim.rotation.x = -0.24;
  handGroup.add(knuckleTrim);

  const thumbRoot = new THREE.Group();
  thumbRoot.position.set(sideSign * -0.044, -0.052, 0.014);
  thumbRoot.rotation.set(0.35, sideSign * 0.55, sideSign * -0.45);
  handGroup.add(thumbRoot);

  const thumbProx = new THREE.Mesh(capsuleGeo(0.012, 0.013, 0.026, 10), skinMat);
  thumbProx.position.set(0, -0.016, 0);
  thumbProx.castShadow = true;
  thumbRoot.add(thumbProx);

  const thumbDist = new THREE.Group();
  thumbDist.position.set(0, -0.032, 0);
  thumbDist.rotation.x = 0.35;
  thumbRoot.add(thumbDist);

  const thumbTip = new THREE.Mesh(capsuleGeo(0.01, 0.0115, 0.022, 10), skinMat);
  thumbTip.position.set(0, -0.013, 0);
  thumbTip.castShadow = true;
  thumbDist.add(thumbTip);

  const fingerSpecs = [
    { name: 'index',  x: sideSign * -0.028, len1: 0.032, len2: 0.025, r: 0.0105 },
    { name: 'middle', x: sideSign * -0.009, len1: 0.036, len2: 0.028, r: 0.011  },
    { name: 'ring',   x: sideSign *  0.010, len1: 0.033, len2: 0.025, r: 0.0102 },
    { name: 'pinky',  x: sideSign *  0.028, len1: 0.025, len2: 0.019, r: 0.009  }
  ];

  const fingers = [];
  fingerSpecs.forEach((sp, idx) => {
    const fBase = new THREE.Group();
    fBase.name = handGroup.name + '_' + sp.name;
    fBase.position.set(sp.x, -0.096, 0.004);
    fBase.rotation.x = 0.62 + idx * 0.04;
    handGroup.add(fBase);

    const phal1 = new THREE.Mesh(capsuleGeo(sp.r * 0.94, sp.r, sp.len1, 10), skinMat);
    phal1.position.set(0, -sp.len1 * 0.5, 0);
    phal1.castShadow = true;
    fBase.add(phal1);

    const fMid = new THREE.Group();
    fMid.position.set(0, -sp.len1, 0);
    fMid.rotation.x = 0.55 + idx * 0.03;
    fBase.add(fMid);

    const phal2 = new THREE.Mesh(capsuleGeo(sp.r * 0.82, sp.r * 0.92, sp.len2, 10), skinMat);
    phal2.position.set(0, -sp.len2 * 0.5, 0);
    phal2.castShadow = true;
    fMid.add(phal2);

    fingers.push({ base: fBase, mid: fMid, idx });
  });

  const middleEmoteNode = new THREE.Group();
  middleEmoteNode.position.set(sideSign * -0.009, -0.095, 0.004);
  const middleExtendedMesh = new THREE.Mesh(capsuleGeo(0.011, 0.012, 0.072, 12), skinMat);
  middleExtendedMesh.position.set(0, -0.038, 0);
  middleExtendedMesh.castShadow = true;
  middleEmoteNode.add(middleExtendedMesh);
  middleEmoteNode.visible = false;
  handGroup.add(middleEmoteNode);

  return { handGroup, thumbRoot, thumbDist, fingers, middleEmoteNode };
}

function setHelmetAccent(b, col) { const c = new THREE.Color(col), l = .299 * c.r + .587 * c.g + .114 * c.b; b.ha.color.set(l > .5 ? 0x14161b : 0xf4f4f4); }
