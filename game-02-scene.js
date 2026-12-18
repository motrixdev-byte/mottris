'use strict';
/* game-02-scene.js — Three.js sahne, kamera, ışıklar, resize */
/* ================= SAHNE ================= */
const renderer = new THREE.WebGLRenderer({ canvas: $('#c'), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fc4e8);
scene.fog = new THREE.Fog(0x9fc4e8, 220, 900);
const camera = new THREE.PerspectiveCamera(65, 1, 0.1, 1800);
const hemi = new THREE.HemisphereLight(0xdfeaff, 0x556070, 0.95); scene.add(hemi);
const tunLight = new THREE.PointLight(0xfff0c8, 0, 40); scene.add(tunLight);
const SKYC = new THREE.Color(0x9fc4e8), DARKC = new THREE.Color(0x15171c); let tunK = 0;
const sun = new THREE.DirectionalLight(0xffffff, 0.85);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 10, far: 400 });
scene.add(sun, sun.target);
function resize() { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
