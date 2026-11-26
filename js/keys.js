// The hotkeys as a slab of real keycaps. They follow the visitor's own keyboard:
// hold Ctrl, Shift, 8 or 9 and the matching cap goes down.

import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/addons/RoomEnvironment.js';

const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const U = 1.9, GAP = .14, DEPTH = 1.78, HEIGHT = .95;
const LAYOUT = [
  {id: 'ctrl', label: isMac ? 'control' : 'Ctrl', w: 1.5, codes: ['ControlLeft', 'ControlRight', 'MetaLeft', 'MetaRight']},
  {id: 'shift', label: 'Shift', w: 2.25, codes: ['ShiftLeft', 'ShiftRight']},
  {id: '8', label: '8', small: '*', w: 1, codes: ['Digit8', 'Numpad8']},
  {id: '9', label: '9', small: '(', w: 1, codes: ['Digit9', 'Numpad9'], accent: true},
];

function keycapGeometry(w) {
  const g = new RoundedBoxGeometry(w, HEIGHT, DEPTH, 4, .17);
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const f = (v.y + HEIGHT / 2) / HEIGHT;           // 0 at the bottom, 1 at the top
    v.x *= 1 - f * (.3 / w);                          // sides lean in
    v.z = v.z * (1 - f * (.34 / DEPTH)) - f * .07;   // and the top tilts back a little
    p.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

function legendTexture(key, w, dark) {
  const px = 192, cv = document.createElement('canvas');
  cv.width = Math.round(px * w); cv.height = px;
  const g = cv.getContext('2d');
  g.fillStyle = dark ? '#141414' : '#f2f1ec';
  g.textBaseline = 'middle';
  if (key.small) {
    g.textAlign = 'center';
    g.font = '400 44px "Geist Mono", monospace';
    g.globalAlpha = .45; g.fillText(key.small, cv.width / 2, px * .3);
    g.globalAlpha = 1; g.font = '500 76px Onest, sans-serif';
    g.fillText(key.label, cv.width / 2, px * .62);
  } else {
    g.textAlign = 'left';
    g.font = `500 ${key.label.length > 5 ? 50 : 56}px Onest, sans-serif`;
    g.fillText(key.label, 30, px * .66);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export async function createKeys(canvas, {onCombo, hint} = {}) {
  await document.fonts.ready;
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: true});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .6;

  const camera = new THREE.PerspectiveCamera(28, 1, .1, 100);
  const key = new THREE.DirectionalLight(0xffffff, 3);
  key.position.set(-4, 10, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, {left: -8, right: 8, top: 6, bottom: -6, near: 1, far: 30});
  key.shadow.bias = -.0005; key.shadow.normalBias = .02;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, 2.2);
  rim.position.set(6, 3, -8);
  scene.add(rim);
  const glow = new THREE.PointLight(0x5fd38a, 0, 10, 1.5);
  scene.add(glow);

  const total = LAYOUT.reduce((s, k) => s + k.w * U, 0) + GAP * (LAYOUT.length - 1);
  const rig = new THREE.Group();
  scene.add(rig);

  const plate = new THREE.Mesh(
    new RoundedBoxGeometry(total + .7, .5, DEPTH + .7, 4, .16),
    new THREE.MeshStandardMaterial({color: 0x0c0c0c, metalness: .7, roughness: .38}),
  );
  plate.position.y = -.25;
  plate.receiveShadow = true;
  rig.add(plate);

  const caps = [];
  let x = -total / 2;
  for (const k of LAYOUT) {
    const w = k.w * U - GAP / 2;
    const dark = !!k.accent;
    const mat = new THREE.MeshPhysicalMaterial({
      color: dark ? 0xf2f1ec : 0x121212, roughness: dark ? .42 : .5, clearcoat: .5, clearcoatRoughness: .45,
      emissive: 0x5fd38a, emissiveIntensity: 0,
    });
    const cap = new THREE.Mesh(keycapGeometry(w), mat);
    cap.castShadow = cap.receiveShadow = true;
    const legend = new THREE.Mesh(
      new THREE.PlaneGeometry(w - .42, DEPTH - .5),
      new THREE.MeshBasicMaterial({map: legendTexture(k, (w - .42) / (DEPTH - .5), dark), transparent: true, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2}),
    );
    legend.rotation.x = -Math.PI / 2;
    legend.position.set(0, HEIGHT / 2 + .004, -.07);
    cap.add(legend);
    const holder = new THREE.Group();
    holder.position.set(x + (k.w * U) / 2, HEIGHT / 2 + .06, 0);
    holder.add(cap);
    rig.add(holder);
    caps.push({...k, cap, mat, y: 0, v: 0, held: false, from: 0, to: 0});
    x += k.w * U + GAP;
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // frame the whole slab, front and center, like a keyboard in front of the screen above it
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dist = Math.max((total + 1.4) / (2 * tan * camera.aspect) / .76, 4.2 / (2 * tan) / .84);
    camera.position.set(0, dist * .74, dist * .67);
    camera.lookAt(0, -.15, .2);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  // keyboard
  const byCode = new Map();
  for (const c of caps) for (const code of c.codes) byCode.set(code, c);
  addEventListener('keydown', e => { const c = byCode.get(e.code); if (c) c.held = true; });
  addEventListener('keyup', e => { const c = byCode.get(e.code); if (c) c.held = false; });
  addEventListener('blur', () => caps.forEach(c => { c.held = false; }));

  // pointer: hover lifts a cap, a click presses it; clicking 8 or 9 plays the whole combination
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(9, 9);
  const tilt = {x: 0, y: 0};
  const pick = () => { ray.setFromCamera(ndc, camera); const h = ray.intersectObjects(caps.map(c => c.cap), false)[0]; return h && caps.find(c => c.cap === h.object); };
  const aim = e => {
    const r = canvas.getBoundingClientRect();
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  };
  canvas.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    aim(e); tilt.x = ndc.x; tilt.y = ndc.y;
  });
  canvas.addEventListener('pointerleave', () => { ndc.set(9, 9); tilt.x = tilt.y = 0; });
  canvas.addEventListener('click', e => {
    aim(e);                         // a tap has no hover before it, so aim at the click itself
    const c = pick();
    if (e.pointerType && e.pointerType !== 'mouse') setTimeout(() => ndc.set(9, 9), 300);
    if (!c) return;
    if (c.id === '8' || c.id === '9') api.play(c.id, true);
    else { c.from = performance.now(); c.to = c.from + 160; }
  });

  const idle = hint?.textContent;   // the page's guide owns this line; it is only borrowed after an answer
  let visible = false, flash = 0, guiding = false, prev = performance.now();
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, {rootMargin: '120px'}).observe(canvas);

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - prev) / 1000); prev = now;
    if (!visible || document.hidden) return;
    const hovered = pick();
    canvas.style.cursor = hovered ? 'pointer' : '';
    for (const c of caps) {
      const down = c.held || (now >= c.from && now < c.to);
      const target = down ? -.3 : c === hovered ? .07 : 0;
      c.v += (target - c.y) * 380 * dt;          // a stiff spring, like a real switch
      c.v *= Math.pow(.0009, dt);
      c.y += c.v * dt;
      c.cap.position.y = c.y;
      // while guiding, Ctrl, Shift and 9 breathe green; after an answer the 9 flashes
      const pulse = guiding && c.id !== '8' ? (c.accent ? .12 : .1) + Math.sin(now / 220) * (c.accent ? .08 : .07) : 0;
      c.mat.emissiveIntensity = Math.max(pulse, c.accent ? flash * .55 : 0);
    }
    flash = Math.max(0, flash - dt * .8);
    glow.intensity = flash * 30;
    const nine = caps.find(c => c.accent).cap;
    nine.getWorldPosition(glow.position); glow.position.y += 1.2;
    rig.rotation.y += ((tilt.x * .1) - rig.rotation.y) * Math.min(1, dt * 4);
    rig.rotation.x += ((-tilt.y * .06) - rig.rotation.x) * Math.min(1, dt * 4);
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);

  const api = {
    /** Press Ctrl, Shift and the digit in sequence, as fingers would. fromClick: also run the action. */
    play(digit, fromClick = false) {
      const now = performance.now();
      const [ctrl, shift] = caps;
      const d = caps.find(c => c.id === digit);
      Object.assign(ctrl, {from: now, to: now + 600});
      Object.assign(shift, {from: now + 100, to: now + 600});
      Object.assign(d, {from: now + 220, to: now + 470});
      if (fromClick) setTimeout(() => onCombo?.(digit === '9' ? 'solve' : 'toggle'), 260);
    },
    /** The answer is in: the "9" cap lights up green for a moment. */
    guide(on) { guiding = on; },
    lit() {
      flash = 1;
      if (hint) { hint.textContent = 'Сработало: ответ отмечен'; hint.classList.add('is-hit'); clearTimeout(api._h); api._h = setTimeout(() => { hint.classList.remove('is-hit'); hint.textContent = hint.classList.contains('is-go') ? 'Или нажмите Ctrl + Shift + 9 на своей клавиатуре' : idle; }, 2600); }
    },
  };
  return api;
}
