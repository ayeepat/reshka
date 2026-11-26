// One WebGL canvas for every cube sculpture on a page. It is fixed behind the page content and
// transparent; each sculpture ("view") draws only inside the box of its own placeholder
// element, so a page can hold a dozen of them for the price of one context.

import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/RoomEnvironment.js';

export function createStage() {
  const canvas = document.createElement('canvas');
  canvas.className = 'stage3d';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);

  const small = matchMedia('(max-width: 760px)').matches;
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: true, powerPreference: 'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = !small;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.autoClear = false;
  renderer.setClearColor(0x000000, 0);

  const env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
  const views = [];
  const pointer = {x: -1e4, y: -1e4, mouse: false};
  addEventListener('pointermove', e => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.mouse = e.pointerType === 'mouse'; }, {passive: true});

  function resize() { renderer.setSize(innerWidth, innerHeight); }
  addEventListener('resize', resize);
  resize();

  let prev = performance.now() / 1000;
  function frame(ms) {
    requestAnimationFrame(frame);
    const t = ms / 1000, dt = Math.min(.05, t - prev); prev = t;
    if (document.hidden) return;
    renderer.setScissorTest(false);
    renderer.clear();
    renderer.setScissorTest(true);
    const H = innerHeight;
    for (const v of views) {
      const r = v.el.getBoundingClientRect();
      const on = r.width > 0 && r.bottom > -40 && r.top < H + 40;
      if (on && !v.seen) { v.seen = true; v.onFirstSeen?.(t); }
      v.visible = on;
      if (!on) continue;
      v.update(t, dt, r, pointer);
      const y = H - r.bottom;
      renderer.setViewport(r.left, y, r.width, r.height);
      renderer.setScissor(r.left, y, r.width, r.height);
      renderer.render(v.scene, v.camera);
    }
  }
  requestAnimationFrame(frame);

  return {
    THREE, env, renderer, small,
    /** A view needs: el, scene, camera, update(t, dt, rect, pointer). */
    add(view) { view.scene.environment = env; views.push(view); return view; },
  };
}
