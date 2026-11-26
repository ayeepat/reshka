// Cube sculptures. A sculpture is a list of pixel drawings ("shapes") and a timeline of steps;
// on each step every cube flies on its own arc to its place in the next drawing. Letters in a
// drawing pick the color: X paper, G green ("the answer is in"), D graphite. A sculpture
// assembles itself from scattered cubes the first time it scrolls into view.

import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/RoundedBoxGeometry.js';

const SUB = 2;   // cubes per pixel, across
const PALETTE = {
  X: ['#f2f1ec', '#262626', '#8f8e8a'],
  G: ['#5fd38a', '#1d5a36', '#3f9a63'],
  D: ['#1c1c1c', '#1c1c1c', '#3a3a3a'],
};
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const easeOut = t => 1 - (1 - t) ** 3;

function cells(rows, depth) {
  const out = [], h = rows.length, w = Math.max(...rows.map(r => r.length)), s = 1 / SUB;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = rows[y][x];
    if (!k || k === '.') continue;
    for (let sy = 0; sy < SUB; sy++) for (let sx = 0; sx < SUB; sx++) for (let z = 0; z < depth; z++) {
      out.push({p: new THREE.Vector3(x + (sx + .5) * s - w / 2, -(y + (sy + .5) * s - h / 2), (z - (depth - 1) / 2) * s), k});
    }
  }
  return out.sort((a, b) => b.p.y - a.p.y || a.p.x - b.p.x || a.p.z - b.p.z);
}

let seed = 11;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/**
 * shapes: arrays of strings. steps: [{name, to, dur, hold, shake}] — morph to shape `to` over `dur`
 * seconds, then hold. spin: 'y' | 'z' turns the whole sculpture. push: the cursor shoves cubes.
 */
export function createGlyph(stage, el, {shapes, steps, depth = 3, fill = .82, spin = null, push = false, shadows = false, start = 0, dim = 1, onStep, onSettle}) {
  const sets = shapes.map(s => cells(s, depth));
  const N = Math.max(...sets.map(s => s.length));
  const tone = Array.from({length: N}, () => { const r = rand(); return r < .76 ? 0 : r < .9 ? 1 : 2; });
  // per shape: where each cube sits, whether it exists there, and its color
  const pos = [], scl = [], col = [];
  for (const set of sets) {
    const P = [], S = new Float32Array(N), C = [];
    for (let i = 0; i < N; i++) {
      const c = i < set.length ? set[i] : set[Math.floor(rand() * set.length)];
      P.push(c.p); S[i] = i < set.length ? 1 : 0;
      C.push(new THREE.Color(PALETTE[c.k]?.[tone[i]] ?? PALETTE.X[tone[i]]).multiplyScalar(dim));   // dim: background sculptures
    }
    pos.push(P); scl.push(S); col.push(C);
  }
  const maxW = Math.max(...shapes.map(s => Math.max(...s.map(r => r.length))));
  const maxH = Math.max(...shapes.map(s => s.length));

  const delay = new Float32Array(N), arc = new Float32Array(N), spinA = new Float32Array(N);
  const axis = [], scatter = [];
  for (let i = 0; i < N; i++) {
    delay[i] = rand(); arc[i] = 1 + rand() * 3.5;
    spinA[i] = (rand() < .5 ? -1 : 1) * Math.PI * (1 + Math.floor(rand() * 2));
    axis.push(new THREE.Vector3(rand() - .5, rand() - .5, rand() - .5).normalize());
    scatter.push(new THREE.Vector3(rand() - .5, rand() - .5, rand() * .8).normalize().multiplyScalar(14 + rand() * 14));
  }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 200);
  camera.position.set(0, 0, 42);
  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(-8, 12, 14);
  if (shadows) {
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, {left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 60});
    key.shadow.bias = -.001; key.shadow.normalBias = .045;
  }
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, 1.8);
  rim.position.set(10, 3, -12);
  scene.add(rim);

  if (dim < 1) { key.intensity *= dim; rim.intensity *= dim; }   // background sculptures stay in the background
  const mesh = new THREE.InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 2, .14), new THREE.MeshStandardMaterial({roughness: .36}), N);
  mesh.castShadow = mesh.receiveShadow = shadows;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < N; i++) mesh.setColorAt(i, col[start][i]);
  const group = new THREE.Group();
  group.add(mesh);
  scene.add(group);

  const m4 = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), sv = new THREE.Vector3(), tmp = new THREE.Vector3();
  const c = new THREE.Color();
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const hit = new THREE.Vector3(), local = new THREE.Vector3();
  const shove = new Float32Array(N * 3);

  const still = reduce.matches;
  let from = start, to = start, stepI = Math.max(0, steps.findIndex(s => s.to === start && !s.dur)), stepT = 0, settled = true;
  let bootAt = still ? -1e9 : null, size = '', baseScale = 1, recolor = true;

  function go(i) {
    stepI = (i + steps.length) % steps.length;
    const s = steps[stepI];
    from = to; to = s.to; stepT = 0; settled = !s.dur;
    onStep?.(s.name, s);
    if (settled) onSettle?.(s.name, s);
  }

  function layout(r) {
    camera.aspect = r.width / r.height;
    camera.updateProjectionMatrix();
    const visH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    baseScale = Math.min(visH * fill / maxH, visH * camera.aspect * .86 / maxW);
  }

  const view = stage.add({
    el, scene, camera,
    onFirstSeen(t) { if (bootAt === null) bootAt = t; },
    update(t, dt, r, pointer) {
      const k = r.width + 'x' + r.height;
      if (k !== size) { size = k; layout(r); }
      if (bootAt === null) bootAt = t;
      const boot = clamp01((t - bootAt) / 1.9);

      // timeline
      const s = steps[stepI];
      if (!still) stepT += dt;
      const p01 = s.dur ? clamp01(stepT / s.dur) : 1;
      if (!settled && p01 >= 1) { settled = true; onSettle?.(s.name, s); }
      if (!still && boot >= 1 && stepT >= (s.dur || 0) + (s.hold ?? 0) && s.hold !== Infinity) go(stepI + 1);
      const shake = s.shake && !still ? Math.min(1, stepT / .25) : 0;

      group.scale.setScalar(baseScale);
      // lean toward the cursor; spinning sculptures turn on their own
      const tx = pointer.mouse ? (pointer.x / innerWidth * 2 - 1) : 0, ty = pointer.mouse ? (pointer.y / innerHeight * 2 - 1) : 0;
      const sway = still ? 0 : Math.sin(t * .35) * .16;
      if (spin === 'y') group.rotation.y += dt * .9;
      else group.rotation.y += ((tx * .38 + sway) - group.rotation.y) * Math.min(1, dt * 3);
      if (spin === 'z') group.rotation.z -= dt * 1.3;
      group.rotation.x += ((ty * .2) - group.rotation.x) * Math.min(1, dt * 3);
      group.updateMatrixWorld();

      let pushing = false;
      if (push && pointer.mouse) {
        ndc.set((pointer.x - r.left) / r.width * 2 - 1, -((pointer.y - r.top) / r.height) * 2 + 1);
        if (Math.abs(ndc.x) < 1.2 && Math.abs(ndc.y) < 1.2) {
          ray.setFromCamera(ndc, camera);
          if (ray.ray.intersectPlane(plane, hit)) { local.copy(group.worldToLocal(hit)); pushing = true; }
        }
      }

      const morphing = !settled || boot < 1;
      for (let i = 0; i < N; i++) {
        const d = delay[i];
        const kb = easeOut(clamp01(boot * 1.7 - d * .7));
        const km = easeInOut(clamp01(p01 * 1.6 - d * .6));
        p.lerpVectors(pos[from][i], pos[to][i], km);
        p.z += Math.sin(km * Math.PI) * arc[i];
        if (!still) p.y += Math.sin(t * 1.3 + d * 12) * .035;
        if (shake) { p.x += Math.sin(t * 47 + d * 91) * .05 * shake; p.z += Math.sin(t * 39 + d * 57) * .12 * shake; }
        p.lerpVectors(scatter[i], tmp.copy(p), kb);

        const j = i * 3;
        let px = 0, py = 0, pz = 0;
        if (pushing) {
          const dx = p.x - local.x, dy = p.y - local.y, dist = Math.hypot(dx, dy);
          if (dist < 2.6) { const f = (1 - dist / 2.6) ** 2; pz = f * 2.4; px = dx / (dist + .001) * f * .5; py = dy / (dist + .001) * f * .5; }
        }
        shove[j] += (px - shove[j]) * .14; shove[j + 1] += (py - shove[j + 1]) * .14; shove[j + 2] += (pz - shove[j + 2]) * .14;
        p.x += shove[j]; p.y += shove[j + 1]; p.z += shove[j + 2];

        q.setFromAxisAngle(axis[i], Math.sin(km * Math.PI) * spinA[i] * .5 + (1 - kb) * spinA[i] * 2 + shove[j + 2] * .35);
        const sc = scl[from][i] + (scl[to][i] - scl[from][i]) * km;
        sv.setScalar((.86 / SUB) * sc * (.15 + .85 * kb));
        m4.compose(p, q, sv);
        mesh.setMatrixAt(i, m4);
        if (morphing || recolor) mesh.setColorAt(i, c.copy(col[from][i]).lerp(col[to][i], km));
      }
      recolor = false;
      mesh.instanceMatrix.needsUpdate = true;
      if (morphing) mesh.instanceColor.needsUpdate = true;
    },
  });

  scene.environmentIntensity = dim;
  return {
    view,
    /** Jump to the step with this name (used by "solve now"). */
    jump(name) { const i = steps.findIndex(s => s.name === name); if (i >= 0) go(i); },
    get step() { return steps[stepI].name; },
    center() { const r = el.getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + r.height / 2}; },
  };
}
