
'use strict';
/* game-20-main-loop.js — Ana döngü loop() */
/* ================= DÖNGÜ ================= */

let last = performance.now(), orbit = 0;

function loop(now) {
  requestAnimationFrame(loop);

  const dt = Math.min(.05, (now - last) / 1000);
  last = now;

  if (mode === 'play') {
    if (!paused) stepMe(dt, keys);
    else if (net.room) stepMe(dt, {});

    sendState(now);
  }

  updateRemotes(dt);

  const inG = mode !== 'play' &&
    ($('#s-admin').classList.contains('on') ||
     $('#s-garage').classList.contains('on'));

  const BX = inG ? GX : me.x;
  const BY = inG ? GY : me.y;
  const BZ = inG ? GZ : me.z;

  garage.set(inG);

  if (inG !== gWas) {
    gWas = inG;

    const sc = sun.shadow.camera;

    if (inG) {
      Object.assign(sc, {
        left: -9,
        right: 9,
        top: 9,
        bottom: -9,
        near: 1,
        far: 40
      });
    } else {
      Object.assign(sc, {
        left: -70,
        right: 70,
        top: 70,
        bottom: -70,
        near: 10,
        far: 400
      });
    }

    sc.updateProjectionMatrix();
  }

  if (inG) garage.update(now / 1000);

  const prev = mode !== 'play';

  const curPoseState = {
    x: BX,
    y: BY,
    z: BZ,
    h: inG ? .0 : me.h,
    w: me.w,
    sl: me.sl,
    lean: prev ? 0 : me.lean,
    v: prev ? 3 : me.v,
    steer: inG ? 0 : (prev ? Math.sin(orbit * 4) * .9 : me.steer),
    f: me.fallen,
    lb: me.lb,
    air: me.air,
    foot: !prev && !!me.onFoot,
    fx: me.fx,
    fy: me.fy,
    fz: me.fz,
    fh: me.fh,
    fph: me.fph,
    fsp: me.fsp,
    fk: me.fk
  };

  const onF = mode === 'play' && !!me.onFoot;

  const FX = onF ? me.fx : me.x;
  const FY = onF ? me.fy : me.y;
  const FZ = onF ? me.fz : me.z;
  const FH = onF ? me.fh : me.h;

  updateFootHint();

  applyPose(bike, curPoseState, dt);

  maybeSmoke(
    me,
    me,
    dt,
    mode === 'play' &&
    !me.fallen &&
    (
      (Math.abs(me.slip) > .2 && Math.abs(me.v) > 5) ||
      (me.rb && me.v > 8 && me.brk > .3) ||
      me.kick > .3 ||
      me.drK > .3
    )
  );

  if (me.fallen || mode !== 'play') me.emote = 0;

  if (me.emote) {
    if (WHEELIE_EMOTES.has(me.emote)) {
      if (!isWheelieActive(me)) {
        me.emote = 0;
        me.emT = 0;
      } else {
        me.emT += dt;
      }
    } else {
      me.emT += dt;

      if (me.emT > EMOTE_DUR[me.emote]) {
        me.emote = 0;
      }
    }
  }

  poseRider(bike, me.emote, me.emT, curPoseState);
  updateSmoke(dt);

  const admOn = $('#s-admin').classList.contains('on');
  const adm = mode !== 'play' &&
    (admOn || $('#s-garage').classList.contains('on'));

  const av = admOn ? adminView : 'orbit';

  if (adm) {
    camera.setViewOffset(
      innerWidth,
      innerHeight,
      -innerWidth * .17,
      0,
      innerWidth,
      innerHeight
    );
  } else if (camera.view && camera.view.enabled) {
    camera.clearViewOffset();
  }

  const povOn = mode === 'play' &&
    camMode === 1 &&
    !me.fallen &&
    !me.onFoot;

  const helmOn = !!cfg.helm &&
    !me.onFoot &&
    mode !== 'x';

  if (bike.helmetGroup) bike.helmetGroup.visible = !povOn && helmOn;
  if (bike.hoodUp) bike.hoodUp.visible = !povOn && !helmOn;
  if (bike.hoodDown) bike.hoodDown.visible = !povOn && helmOn;
  if (bike.faceNode) bike.faceNode.visible = !povOn;
  bike.torso.visible = !povOn;

  if (mode === 'play') {
    const sp = Math.abs(me.v);
    const sh = me.shake * .12;
    const rn = () => (Math.random() - .5) * sh;

    if (povOn) {
      bike.root.updateMatrixWorld(true);

      const hp = new THREE.Vector3();
      bike.head.getWorldPosition(hp);

      const k2 = Math.min(1, dt * 10);

      pov.p = lerp(pov.p, me.w * .5 + me.sl * .8, k2);
      pov.r = lerp(pov.r, me.lean * .3, k2);

      const hh = cfg.povH == null ? .05 : cfg.povH;
      const fz = cfg.povZ == null ? 0 : cfg.povZ;

      const cx = hp.x + Math.sin(me.h) * fz;
      const cy = hp.y + hh;
      const cz = hp.z + Math.cos(me.h) * fz;

      camera.rotation.order = 'YXZ';

      camera.position.set(
        cx + rn(),
        cy + rn(),
        cz + rn()
      );

      camera.rotation.set(
        -(cfg.povP == null ? .55 : cfg.povP) + pov.p,
        me.h + Math.PI,
        pov.r
      );

      camera.fov = lerp(
        camera.fov,
        86 + Math.min(sp, 50) * .2,
        Math.min(1, dt * 3)
      );

    } else {
      camera.rotation.order = 'XYZ';

      camH += angDiff(camH, FH) * Math.min(1, dt * 3.5);

      const d = onF ? 3.6 : 6.2 + Math.min(sp, 60) * .03;

      const des = new THREE.Vector3(
        FX - Math.sin(camH) * d,
        FY + (onF ? 1.9 : 2.4 + Math.max(0, me.w) * .9),
        FZ - Math.cos(camH) * d
      );

      camera.position.lerp(des, Math.min(1, dt * 8));

      camera.lookAt(
        FX + Math.sin(camH) * 3,
        FY + (onF ? 1.35 : 1.1),
        FZ + Math.cos(camH) * 3
      );

      camera.position.x += rn();
      camera.position.y += rn();

      camera.fov = lerp(
        camera.fov,
        65 + Math.min(sp, 50) * .3,
        Math.min(1, dt * 3)
      );
    }

    camera.near = povOn ? .05 : .3;
    camera.updateProjectionMatrix();

    updateHud(dt);

  } else {

    if (inG && !admOn) {
      // MOTRIX garajı: sabit kamera, otomatik dönüş yok.
      camera.position.set(BX, 1.75, BZ + 9.4);
      camera.lookAt(BX, 1.05, BZ);

    } else {
      // Yönetici kamerasının mevcut orbit sistemi korunur.
      if (performance.now() > gPause) {
        orbit += dt * .25;
      }

      const dist = adm ? 4.6 : 9;

      let cp = [
        BX + Math.sin(orbit) * dist,
        2.4,
        BZ + Math.cos(orbit) * dist
      ];

      let ct = [
        BX,
        inG ? .78 : .9,
        BZ
      ];

      if (adm) {
        ct = [BX, .6 + BY, BZ + .6];

        cp =
          av === 'side'
            ? [BX + 4.6, .8 + BY, BZ + .6]
            : av === 'front'
              ? [BX, .9 + BY, BZ + 5.6]
              : av === 'top'
                ? [BX, 5.6, BZ + 1.1]
                : [
                    BX + Math.sin(orbit) * dist,
                    1.6,
                    BZ + .6 + Math.cos(orbit) * dist
                  ];
      }

      camera.position.set(cp[0], cp[1], cp[2]);
      camera.lookAt(ct[0], ct[1], ct[2]);
    }

    camera.fov = 65;
    camera.updateProjectionMatrix();
  }

  {
    const tn = mode === 'play' && city.inTunnel(FX, FZ, FY);

    tunK += ((tn ? 1 : 0) - tunK) * Math.min(1, dt * 4);

    hemi.intensity = .95 * (1 - .5 * tunK);
    sun.intensity = .85 * (1 - .85 * tunK);
    tunLight.intensity = 1.1 * tunK;

    tunLight.position.set(FX, FY + 4, FZ);

    scene.background.copy(SKYC).lerp(DARKC, tunK);
    scene.fog.color.copy(scene.background);

    if (inG) {
      hemi.intensity = .42;
      sun.intensity = .62;

      scene.background.set(0x07090d);
      scene.fog.color.copy(scene.background);
      scene.fog.near = 80;
      scene.fog.far = 500;

      tunLight.intensity = 0;

    } else {
      scene.fog.near = 220;
      scene.fog.far = 900;
    }
  }

  if (inG) {
    sun.position.set(BX + 3.5, 9, BZ + 5);
    sun.target.position.set(BX, 0, BZ);

  } else {
    sun.position.set(FX + 80, 140, FZ + 60);
    sun.target.position.set(FX, 0, FZ);
  }

  if (window.mxCam) {
    camera.position.set(...window.mxCam.p);
    camera.lookAt(...window.mxCam.t);
  }

  renderer.render(scene, camera);
}
