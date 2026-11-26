// Home hero: the extension's "?" button as a sculpture of cubes. It plays the product's loop
// in place, where it can be watched: a question waits, Reshka thinks, every cube flies to its
// spot in a "✓" that turns green (the answer is in), then the next question arrives.
// Ctrl+Shift+9 or a click on the sculpture starts a solve right away.

import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/addons/RoomEnvironment.js';

const QUESTION = [
  '..XXXX..',
  '.XXXXXX.',
  'XXX..XXX',
  'XX....XX',
  '.....XXX',
  '....XXX.',
  '...XXX..',
  '...XX...',
  '........',
  '...XX...',
  '...XX...',
];
const CHECK = [
  '..........XX',
  '.........XXX',
  '........XXX.',
  'XX.....XXX..',
  'XXX...XXX...',
  '.XXX.XXX....',
  '..XXXXX.....',
  '...XXX......',
  '....X.......',
];
const SUB = 2;     // cubes per glyph pixel, across
const DEPTH = 3;   // cubes deep
const GLYPH_H = 11;
// seconds per phase of the loop
const T = {question: 3.2, thinking: 1.2, answer: 1.3, shown: 2.8, back: 1.1};
const TONES = [['#f2f1ec', '#5fd38a'], ['#262626', '#1d5a36'], ['#8f8e8a', '#3f9a63']];

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const easeOut = t => 1 - (1 - t) ** 3;
const secs = s => s.toFixed(1).replace('.', ',') + ' с';

function cells(rows) {
  const out = [], h = rows.length, w = rows[0].length, s = 1 / SUB;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (rows[y][x] !== 'X') continue;
    for (let sy = 0; sy < SUB; sy++) for (let sx = 0; sx < SUB; sx++) for (let z = 0; z < DEPTH; z++) {
      out.push(new THREE.Vector3(x + (sx + .5) * s - w / 2, -(y + (sy + .5) * s - h / 2), (z - (DEPTH - 1) / 2) * s));
    }
  }
  return out.sort((a, b) => b.y - a.y || a.x - b.x || a.z - b.z);
}

export function createVoxels(canvas, {onAnswer, caption} = {}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: true, powerPreference: 'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .85;

  const camera = new THREE.PerspectiveCamera(30, 1, .1, 200);
  camera.position.set(0, 0, 42);

  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(-8, 12, 14);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, {left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 60});
  key.shadow.bias = -.001;
  key.shadow.normalBias = .045;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, 1.8);
  rim.position.set(10, 3, -12);
  scene.add(rim);

  const q = cells(QUESTION), c = cells(CHECK);
  const N = Math.max(q.length, c.length);
  const rand = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const from = [], to = [], scatter = [], toScale = new Float32Array(N), delay = new Float32Array(N);
  const arc = new Float32Array(N), spinAxis = [], spin = new Float32Array(N), tone = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    from.push(q[i % q.length]);
    // both glyphs are sorted top to bottom, so cube i keeps roughly its place; spare cubes shrink away
    if (i < c.length) { to.push(c[i]); toScale[i] = 1; }
    else { to.push(c[Math.floor(rand() * c.length)]); toScale[i] = 0; }
    const dir = new THREE.Vector3(rand() - .5, rand() - .5, rand() * .8).normalize();
    scatter.push(dir.multiplyScalar(14 + rand() * 16));
    delay[i] = rand();
    arc[i] = 1.5 + rand() * 4.5;
    spinAxis.push(new THREE.Vector3(rand() - .5, rand() - .5, rand() - .5).normalize());
    spin[i] = (rand() < .5 ? -1 : 1) * Math.PI * (1 + Math.floor(rand() * 2));
    const r = rand();
    tone[i] = r < .76 ? 0 : r < .9 ? 1 : 2;
  }
  const palette = TONES.map(([w, g]) => [new THREE.Color(w), new THREE.Color(g)]);

  const geo = new RoundedBoxGeometry(1, 1, 1, 2, .14);
  const mat = new THREE.MeshStandardMaterial({color: 0xffffff, roughness: .36, metalness: 0});
  const mesh = new THREE.InstancedMesh(geo, mat, N);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const col = new THREE.Color();
  for (let i = 0; i < N; i++) mesh.setColorAt(i, palette[tone[i]][0]);
  const greenNow = new Float32Array(N);
  const group = new THREE.Group();
  group.add(mesh);
  scene.add(group);

  // pointer (mouse only — a finger has no hover), as a point on the glyph's plane
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(9, 9), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const hit = new THREE.Vector3(), local = new THREE.Vector3(9e9, 0, 0);
  const tilt = {x: 0, y: 0};
  const hero = canvas.parentElement;
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const r = canvas.getBoundingClientRect();
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    tilt.x = e.clientX / innerWidth * 2 - 1;
    tilt.y = e.clientY / innerHeight * 2 - 1;
    hero.style.cursor = nearSculpture(e) ? 'pointer' : '';
  }, {passive: true});
  document.documentElement.addEventListener('pointerleave', () => { ndc.set(9, 9); });
  hero.addEventListener('click', e => {
    if (e.target.closest('a, button')) return;
    if (nearSculpture(e)) api.solve();
  });

  const push = new Float32Array(N * 3);
  const m4 = new THREE.Matrix4(), pos = new THREE.Vector3(), quat = new THREE.Quaternion(), scl = new THREE.Vector3();
  const tmp = new THREE.Vector3();

  let width = 1, height = 1, baseScale = 1, center = {x: 0, y: 0}, glyphPx = 100;
  function resize() {
    width = canvas.clientWidth; height = canvas.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    // place the sculpture in screen pixels (the hero can be taller than the window), then convert
    const visH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const visW = visH * camera.aspect;
    const screen = Math.min(innerHeight, height);
    const wide = width > 860 && width / screen > 1.15;
    center = {x: wide ? width * .72 : width / 2, y: wide ? screen * .42 : screen * .25};
    glyphPx = wide ? Math.min(screen * .56, width * .28) : Math.min(screen * .27, width * .46);
    group.position.set((center.x / width - .5) * visW, (.5 - center.y / height) * visH, 0);
    baseScale = glyphPx / height * visH / GLYPH_H;
    if (caption) {
      caption.style.transform = `translate(calc(${Math.round(center.x)}px - 50%), ${Math.round(center.y + glyphPx * .56 + 18)}px)`;
      caption.classList.add('is-placed');
    }
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  function nearSculpture(e) {
    const r = canvas.getBoundingClientRect();
    return Math.hypot(e.clientX - r.left - center.x, e.clientY - r.top - center.y) < glyphPx * .6;
  }

  // the loop
  const auto = !reduce.matches;
  let phase = 'question', phaseT = 0, solveT = 0, number = 3;
  const [led, text, time] = caption ? caption.children : [];
  function label() {
    if (!caption) return;
    led.className = 'led' + (phase === 'thinking' || phase === 'answer' ? ' is-busy' : phase === 'shown' ? ' is-done' : '');
    text.textContent = phase === 'question' ? `Вопрос ${number} из 12`
      : phase === 'shown' ? 'Ответ отмечен'
      : phase === 'back' ? 'Следующий вопрос' : 'Решает…';
    if (phase === 'question' || phase === 'back') time.textContent = '';
  }
  function go(p) { phase = p; phaseT = 0; label(); }
  label();

  const born = performance.now() / 1000;
  let visible = true, prev = born;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(hero);

  function frame(ms) {
    requestAnimationFrame(frame);
    const t = ms / 1000, dt = Math.min(.05, t - prev); prev = t;
    if (!visible || document.hidden) return;
    const still = reduce.matches;
    const boot = still ? 1 : clamp01((t - born) / 2.2);

    phaseT += dt;
    if (phase === 'thinking' || phase === 'answer') { solveT += dt; if (time) time.textContent = secs(solveT); }
    if (phase === 'question' && auto && boot >= 1 && phaseT > T.question) { solveT = 0; go('thinking'); }
    else if (phase === 'thinking' && phaseT > T.thinking) go('answer');
    else if (phase === 'answer' && phaseT > T.answer) { go('shown'); if (time) time.textContent = secs(solveT); onAnswer?.(screenPoint()); }
    else if (phase === 'shown' && auto && phaseT > T.shown) go('back');
    else if (phase === 'back' && phaseT > T.back) { number = number >= 12 ? 3 : number + 1; go('question'); }

    // linear progress of the whole "?" → "✓" flight; each cube eases on its own delay
    const p = phase === 'answer' ? clamp01(phaseT / T.answer) : phase === 'shown' ? 1
      : phase === 'back' ? 1 - clamp01(phaseT / T.back) : 0;
    const jitter = phase === 'thinking' ? Math.min(1, phaseT / .25) : phase === 'answer' ? Math.max(0, 1 - phaseT / .3) : 0;

    group.scale.setScalar(baseScale);
    const sway = still ? 0 : Math.sin(t * .35) * .16;
    group.rotation.y += ((tilt.x * .42 + sway) - group.rotation.y) * Math.min(1, dt * 3);
    group.rotation.x += ((tilt.y * .22) - group.rotation.x) * Math.min(1, dt * 3);
    group.updateMatrixWorld();

    ray.setFromCamera(ndc, camera);
    if (ray.ray.intersectPlane(plane, hit)) local.copy(group.worldToLocal(hit));
    else local.set(9e9, 0, 0);

    let recolor = false;
    for (let i = 0; i < N; i++) {
      const d = delay[i];
      const kb = easeOut(clamp01(boot * 1.7 - d * .7));
      const km = easeInOut(clamp01(p * 1.6 - d * .6));

      pos.lerpVectors(from[i], to[i], km);
      pos.z += Math.sin(km * Math.PI) * arc[i];
      if (!still) pos.y += Math.sin(t * 1.3 + d * 12) * .035;
      if (jitter) { pos.x += Math.sin(t * 47 + d * 91) * .05 * jitter; pos.z += Math.sin(t * 39 + d * 57) * .12 * jitter; }
      pos.lerpVectors(scatter[i], tmp.copy(pos), kb);

      // the cursor shoves cubes toward the camera and slightly outward
      const dx = pos.x - local.x, dy = pos.y - local.y, dist = Math.hypot(dx, dy);
      let px = 0, py = 0, pz = 0;
      if (dist < 2.6) {
        const f = (1 - dist / 2.6) ** 2;
        pz = f * 2.4; px = dx / (dist + .001) * f * .5; py = dy / (dist + .001) * f * .5;
      }
      const j = i * 3;
      push[j] += (px - push[j]) * .14; push[j + 1] += (py - push[j + 1]) * .14; push[j + 2] += (pz - push[j + 2]) * .14;
      pos.x += push[j]; pos.y += push[j + 1]; pos.z += push[j + 2];

      quat.setFromAxisAngle(spinAxis[i], Math.sin(km * Math.PI) * spin[i] * .5 + (1 - kb) * spin[i] * 2 + push[j + 2] * .35);
      scl.setScalar((.86 / SUB) * (1 + (toScale[i] - 1) * km) * (.15 + .85 * kb));
      m4.compose(pos, quat, scl);
      mesh.setMatrixAt(i, m4);

      // a cube turns green as it lands in the "✓"
      const g = clamp01((km - .7) / .3);
      if (Math.abs(g - greenNow[i]) > .01) {
        greenNow[i] = g;
        const [w, gr] = palette[tone[i]];
        mesh.setColorAt(i, col.copy(w).lerp(gr, g));
        recolor = true;
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (recolor) mesh.instanceColor.needsUpdate = true;
    renderer.render(scene, camera);
  }

  function screenPoint() {
    const r = canvas.getBoundingClientRect();
    return {x: r.left + center.x, y: r.top + center.y};
  }

  requestAnimationFrame(frame);
  const api = {
    /** Solve now, as if Ctrl+Shift+9 had been pressed. Returns false if a solve is already showing. */
    solve() {
      if (phase === 'question') { solveT = 0; go('thinking'); return true; }
      if (phase === 'shown' && !auto) { go('back'); return true; }
      return false;
    },
    get visible() { return visible; },
  };
  return api;
}
