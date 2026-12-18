
'use strict';

/* MOTRIX — Keyboard + Mobile Input System */

const keys = {};
let mode = 'menu';
let paused = false;
let camH = 0;
let camMode = 0;

const pov = { p: 0, r: 0, y: 0 };
const GAMEKEYS = new Set([
  'Space',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Tab'
]);

const chatIn = $('#chat-in');

/* =========================
   CONTROL SETTINGS
========================= */

const CONTROL_MODE_KEY = 'motrix-control-mode';

let controlMode = localStorage.getItem(CONTROL_MODE_KEY) || 'auto';

function isMobileDevice() {
  return (
    navigator.maxTouchPoints > 0 ||
    window.matchMedia('(pointer: coarse)').matches
  );
}

function isMobileControlsEnabled() {
  if (controlMode === 'mobile') return true;
  if (controlMode === 'keyboard') return false;
  return isMobileDevice();
}

function setControlMode(value) {
  if (!['auto', 'mobile', 'keyboard'].includes(value)) return;

  controlMode = value;

  try {
    localStorage.setItem(CONTROL_MODE_KEY, value);
  } catch (_) {}

  updateMobileControls();
}

window.setControlMode = setControlMode;

/* =========================
   MOBILE INPUT STATE
========================= */

const mobileInput = {
  steering: 0,
  throttle: false,
  frontBrake: false,
  rearBrake: false,
  clutch: false,
  drift: false,
  joystickPointer: null,
  joystickCenter: { x: 0, y: 0 },
  joystickRadius: 55
};

function mobileSetKey(code, pressed) {
  keys[code] = !!pressed;
}

function clearMobileInput() {
  mobileInput.steering = 0;
  mobileInput.throttle = false;
  mobileInput.frontBrake = false;
  mobileInput.rearBrake = false;
  mobileInput.clutch = false;
  mobileInput.drift = false;

  [
    'KeyW',
    'KeyS',
    'KeyA',
    'KeyD',
    'ShiftLeft',
    'KeyX',
    'Space'
  ].forEach(code => mobileSetKey(code, false));

  const stick = document.getElementById('mobile-stick');
  if (stick) {
    stick.style.transform = 'translate(0px, 0px)';
  }
}

/* =========================
   MOBILE UI
========================= */

let mobileUIInitialized = false;

function createMobileControls() {
  if (mobileUIInitialized) return;

  const root = document.createElement('div');
  root.id = 'motrix-mobile-ui';

  root.innerHTML = `
    <div class="mobile-left">
      <div id="mobile-joystick">
        <div class="mobile-joystick-ring"></div>
        <div id="mobile-stick"></div>
      </div>
    </div>

    <div class="mobile-right">
      <button class="mobile-control mobile-gas" data-control="gas">GAZ</button>
      <button class="mobile-control mobile-front" data-control="front">ÖN FREN</button>
      <button class="mobile-control mobile-rear" data-control="rear">ARKA FREN</button>

      <div class="mobile-action-row">
        <button class="mobile-control" data-control="clutch">DEBRİYAJ</button>
        <button class="mobile-control" data-control="drift">DRİFT</button>
      </div>

      <div class="mobile-action-row">
        <button class="mobile-control" data-action="gear-down">VİTES -</button>
        <button class="mobile-control" data-action="gear-up">VİTES +</button>
      </div>

      <div class="mobile-action-row">
        <button class="mobile-control" data-action="wheelie">TEKER</button>
        <button class="mobile-control" data-action="camera">KAMERA</button>
        <button class="mobile-control" data-action="mount">İN/BİN</button>
      </div>
    </div>
  `;

  document.body.appendChild(root);
  mobileUIInitialized = true;

  setupMobileJoystick();
  setupMobileButtons();
  updateMobileControls();
}

/* =========================
   ANALOG JOYSTICK
========================= */

function setupMobileJoystick() {
  const joystick = document.getElementById('mobile-joystick');
  const stick = document.getElementById('mobile-stick');

  if (!joystick || !stick) return;

  const updateJoystick = event => {
    if (mobileInput.joystickPointer !== event.pointerId) return;

    const dx = event.clientX - mobileInput.joystickCenter.x;
    const dy = event.clientY - mobileInput.joystickCenter.y;

    const radius = mobileInput.joystickRadius;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const scale = distance > radius ? radius / distance : 1;

    const x = dx * scale;
    const y = dy * scale;

    stick.style.transform = `translate(${x}px, ${y}px)`;

    mobileInput.steering = Math.max(-1, Math.min(1, x / radius));

    mobileSetKey('KeyA', mobileInput.steering < -0.18);
    mobileSetKey('KeyD', mobileInput.steering > 0.18);
  };

  joystick.addEventListener('pointerdown', event => {
    if (!isMobileControlsEnabled()) return;

    event.preventDefault();

    const rect = joystick.getBoundingClientRect();

    mobileInput.joystickPointer = event.pointerId;
    mobileInput.joystickCenter = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2
    };

    joystick.setPointerCapture(event.pointerId);
    updateJoystick(event);
  });

  joystick.addEventListener('pointermove', updateJoystick);

  const releaseJoystick = event => {
    if (mobileInput.joystickPointer !== event.pointerId) return;

    mobileInput.joystickPointer = null;
    mobileInput.steering = 0;

    mobileSetKey('KeyA', false);
    mobileSetKey('KeyD', false);

    stick.style.transform = 'translate(0px, 0px)';
  };

  joystick.addEventListener('pointerup', releaseJoystick);
  joystick.addEventListener('pointercancel', releaseJoystick);
  joystick.addEventListener('lostpointercapture', releaseJoystick);
}

/* =========================
   MOBILE BUTTONS
========================= */

function setupMobileButtons() {
  const root = document.getElementById('motrix-mobile-ui');

  if (!root) return;

  root.querySelectorAll('[data-control]').forEach(button => {
    const control = button.dataset.control;

    const mapping = {
      gas: 'KeyW',
      front: 'KeyS',
      rear: 'KeyX',
      clutch: 'ShiftLeft',
      drift: 'KeyX'
    };

    const code = mapping[control];

    if (!code) return;

    const press = event => {
      if (!isMobileControlsEnabled()) return;

      event.preventDefault();

      button.classList.add('active');

      if (control === 'gas') mobileInput.throttle = true;
      if (control === 'front') mobileInput.frontBrake = true;
      if (control === 'rear') mobileInput.rearBrake = true;
      if (control === 'clutch') mobileInput.clutch = true;
      if (control === 'drift') mobileInput.drift = true;

      mobileSetKey(code, true);
    };

    const release = event => {
      event.preventDefault();

      button.classList.remove('active');

      if (control === 'gas') mobileInput.throttle = false;
      if (control === 'front') mobileInput.frontBrake = false;
      if (control === 'rear') mobileInput.rearBrake = false;
      if (control === 'clutch') mobileInput.clutch = false;
      if (control === 'drift') mobileInput.drift = false;

      if (control === 'front') {
        mobileSetKey('KeyS', false);
      }

      if (control === 'rear') {
        mobileSetKey('KeyX', mobileInput.drift);
      }

      if (control === 'drift') {
        mobileSetKey('KeyX', mobileInput.rearBrake);
      }

      if (control === 'gas') mobileSetKey('KeyW', false);
      if (control === 'clutch') mobileSetKey('ShiftLeft', false);
    };

    button.addEventListener('pointerdown', press);
    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('lostpointercapture', release);
    button.addEventListener('contextmenu', event => event.preventDefault());
  });

  root.querySelectorAll('[data-action]').forEach(button => {
    button.addEventListener('pointerdown', event => {
      if (!isMobileControlsEnabled()) return;

      event.preventDefault();

      const action = button.dataset.action;

      if (action === 'gear-up') shiftGear(1);
      if (action === 'gear-down') shiftGear(-1);
      if (action === 'camera') camMode ^= 1;
      if (action === 'mount') toggleMount();

      if (action === 'wheelie') {
        mobileSetKey('Space', true);
        setTimeout(() => mobileSetKey('Space', false), 180);
      }
    });
  });
}

/* =========================
   VISIBILITY
========================= */

function updateMobileControls() {
  const root = document.getElementById('motrix-mobile-ui');
  if (!root) return;

  const enabled = isMobileControlsEnabled();

  root.classList.toggle('mobile-visible', enabled);

  if (!enabled) clearMobileInput();
}

function initMobileControls() {
  createMobileControls();

  const selector = document.getElementById('o-control-mode');

  if (selector) {
    selector.value = controlMode;

    selector.addEventListener('change', () => {
      setControlMode(selector.value);
    });
  }

  updateMobileControls();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initMobileControls);
} else {
  initMobileControls();
}

/* =========================
   KEYBOARD INPUT
========================= */

addEventListener('keydown', e => {
  if (e.target === chatIn) {
    if (e.code === 'Enter') {
      const t = chatIn.value.trim();

      if (t) {
        if (net.room) send({ t: 'chat', m: t });
        else addChat(cfg.name, t);
      }

      chatIn.value = '';
      closeChat();
    } else if (e.code === 'Escape') {
      closeChat();
    }

    return;
  }

  if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;

  if (GAMEKEYS.has(e.code)) e.preventDefault();

  if (mode !== 'play') return;

  if (e.code === 'Escape') {
    togglePause();
    return;
  }

  if (paused) return;

  if (e.code === 'Enter') {
    chatIn.classList.add('open');
    chatIn.focus();

    for (const c in keys) keys[c] = false;

    e.preventDefault();
    return;
  }

  if (e.repeat) return;

  keys[e.code] = true;

  if (/^(Digit|Numpad)[1-5]$/.test(e.code) && !me.fallen && !me.trans) {
    const num = +e.code.slice(-1);

    if (WHEELIE_EMOTES.has(num) && !isWheelieActive(me)) {
      toast('Bu hareket sadece teker üstündeyken (ön teker havadayken) çalışır!');
    } else {
      me.emote = num;
      me.emT = 0;
      me.emN = (me.emN + 1) % 1000;
    }
  }

  if (e.code === 'KeyE') shiftGear(1);
  if (e.code === 'KeyQ') shiftGear(-1);

  if (
    e.code === 'Space' &&
    !me.fallen &&
    me.onFoot &&
    !me.fair &&
    !me.trans
  ) {
    me.fair = true;
    me.fvy = 4.8;
  }

  if (e.code === 'KeyF') toggleMount();

  if (
    e.code === 'KeyH' &&
    mode === 'play' &&
    !me.onFoot &&
    !me.fallen
  ) {
    cfg.helm = !cfg.helm;
    saveCfg();
    toast(cfg.helm ? 'Kask takıldı.' : 'Kask çıkarıldı, kapüşon yukarıda.');
  }

  if (e.code === 'KeyT') resetMe();
  if (e.code === 'KeyC') camMode ^= 1;

  if (e.code === 'KeyJ') {
    $('#help').classList.toggle('hidden');
  }
});

addEventListener('keyup', e => {
  keys[e.code] = false;
});

addEventListener('blur', () => {
  for (const c in keys) keys[c] = false;
  clearMobileInput();
});

function closeChat() {
  chatIn.classList.remove('open');
  chatIn.blur();
}
