'use strict';
/* game-01-config.js — Ayarlar / profil (cfg, localStorage) */
/* ================= AYARLAR / PROFİL ================= */
const COLORS = ['#3dd4ff', '#ffb347', '#ff5a4d', '#5be3a0', '#b48cff', '#ff7ac8', '#f2f2f2', '#ffe04d'];
let saved = {}; try { saved = JSON.parse(localStorage.getItem('mx_cfg')) || {}; } catch (e) {}
const cfg = Object.assign({ name: 'Surucu' + Math.floor(Math.random() * 900 + 100), color: COLORS[0], jacket: '#ffffff', helmet: '#f2f2f2', pants: '#ffffff', helm: false, balance: .6, povH: .05, povP: .55, povZ: 0, auto: true, shadows: true,
  server: 'ws://' + (location.hostname || 'localhost') + ':8080' }, saved);
if (saved.look !== 3) { cfg.jacket = '#ffffff'; cfg.pants = '#ffffff'; cfg.helm = false; cfg.look = 3; }
const saveCfg = () => { try { localStorage.setItem('mx_cfg', JSON.stringify(cfg)); } catch (e) {} };
