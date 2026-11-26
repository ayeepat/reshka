// Each feature tile demonstrates its feature in a small loop, only while it is on screen.

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const wait = ms => new Promise(r => setTimeout(r, ms));

async function type(el, text, speed = 45, alive) {
  el.classList.add('is-typing');
  for (let i = 1; i <= text.length && alive(); i++) { el.textContent = text.slice(0, i); await wait(speed); }
  el.classList.remove('is-typing');
}

const loops = {
  async fields(tile, alive) {
    const [radio, check, text, num, sel] = tile.querySelectorAll('.viz-fields > span');
    const bs = [text, num, sel].map(s => s.querySelector('b'));
    while (alive()) {
      for (const s of [radio, check, text, num, sel]) s.classList.remove('is-on');
      bs.forEach(b => { b.textContent = ''; });
      await wait(700);
      for (const s of [radio, check]) { if (!alive()) return; s.classList.add('is-on'); await wait(380); }
      for (const [s, b] of [[text, bs[0]], [num, bs[1]], [sel, bs[2]]]) {
        if (!alive()) return;
        s.classList.add('is-on'); await type(b, b.dataset.type, 70, alive); await wait(220);
      }
      await wait(2200);
    }
  },

  async formula(tile, alive) {
    const cv = tile.querySelector('canvas'), g = cv.getContext('2d');
    const scan = tile.querySelector('.scan');
    const W = cv.width, H = cv.height;
    const off = new OffscreenCanvas(W, H), o = off.getContext('2d');
    o.fillStyle = '#fff'; o.font = '500 19px Onest, sans-serif'; o.textBaseline = 'middle';
    o.fillText('√(x²+9) = 5', 2, H / 2 + 1);
    const src = o.getImageData(0, 0, W, H).data;
    const draw = edge => {
      const img = g.createImageData(W, H);
      for (let i = 0; i < W * H; i++) {
        const on = src[i * 4 + 3] > 100, x = i % W;
        const v = on ? (x < edge ? 242 : 70) : (x < edge && ((x + (i / W | 0)) & 1) && x > edge - 3 ? 40 : 0);
        img.data.set([v, v, v * (on && x < edge ? .98 : 1), 255], i * 4);
      }
      g.putImageData(img, 0, 0);
    };
    while (alive()) {
      draw(0); scan.style.opacity = 1;
      const t0 = performance.now();
      while (alive()) {
        const k = Math.min(1, (performance.now() - t0) / 1600);
        const edge = Math.round(k * W);
        draw(edge);
        scan.style.transform = `translateX(${edge / W * cv.clientWidth}px)`;
        if (k === 1) break;
        await wait(16);
      }
      scan.style.opacity = 0;
      await wait(1800);
    }
  },

  async work(tile, alive) {
    const line = tile.querySelector('.w-line'), ans = tile.querySelector('.w-ans');
    while (alive()) {
      line.textContent = ''; ans.style.opacity = 0;
      await wait(500);
      await type(line, line.dataset.type, 42, alive);
      ans.style.transition = 'opacity .4s'; ans.style.opacity = 1;
      await wait(2600);
    }
  },

  async duo(tile, alive) {
    const v = tile.querySelector('.viz-duo');
    while (alive()) { v.classList.remove('is-done'); await wait(1400); v.classList.add('is-done'); await wait(2600); }
  },

  async route(tile, alive) {
    const path = tile.querySelector('.r-live'), packet = tile.querySelector('.r-packet');
    const len = path.getTotalLength();
    let t0 = performance.now();
    while (alive()) {
      const k = ((performance.now() - t0) / 1400) % 1;
      const p = path.getPointAtLength(k * len);
      packet.setAttribute('transform', `translate(${p.x} ${p.y})`);
      await wait(16);
    }
  },

  async update(tile, alive) {
    const v = tile.querySelector('.viz-update');
    while (alive()) { v.classList.remove('is-new'); await wait(1800); v.classList.add('is-new'); await wait(2600); }
  },
};

export function startFeatures() {
  for (const tile of document.querySelectorAll('[data-viz]')) {
    const run = loops[tile.dataset.viz];
    let token = 0;
    new IntersectionObserver(([e]) => {
      const mine = ++token;
      if (!e.isIntersecting) return;
      if (reduce.matches) { tile.querySelector('.viz')?.classList.add('is-done', 'is-new'); return; }
      run(tile, () => token === mine);
    }, {threshold: .35}).observe(tile);
  }
}
