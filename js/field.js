// The field: the grid of cells behind the whole page.
// It is drawn at one canvas pixel per cell and scaled up with nearest-neighbour filtering,
// so ~15k cells cost a fraction of a millisecond per frame. The cells belong to the page,
// not the screen: they scroll with the content, and so does anything you draw on them.

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
const SIGNAL = [95, 211, 138];
const TRAIL_LIFE = 0.85;  // seconds a cursor mark stays on the field

function hash(x, y) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function createField(canvas, layer) {
  const ctx = canvas.getContext('2d', {alpha: false});
  let cell = 14, cols = 0, rows = 0, img = null, acc = null, tint = null;
  const trail = [];   // {x, y, t} in page px
  const pulses = [];  // {x, y, t, speed, life, width, green}
  const pointer = {x: 0, y: 0, inside: false};
  let booted = false;
  try { booted = sessionStorage.getItem('reshka-field') === '1'; sessionStorage.setItem('reshka-field', '1'); } catch {}
  const born = performance.now() / 1000 - (booted ? 10 : 0);   // the power-on sweep plays on the first page of a visit only
  let last = null;

  function resize() {
    cell = innerWidth <= 700 ? 10 : 14;
    cols = Math.ceil(innerWidth / cell) + 1;
    rows = Math.ceil(innerHeight / cell) + 2;
    canvas.width = cols; canvas.height = rows;
    canvas.style.width = cols * cell + 'px';
    canvas.style.height = rows * cell + 'px';
    layer.style.width = cols * cell + 'px';
    layer.style.height = rows * cell + 'px';
    img = ctx.createImageData(cols, rows);
    acc = new Float32Array(cols * rows);
    tint = new Float32Array(cols * rows);
  }

  // A soft round brush, in cell units, on the viewport-sized buffer.
  function stamp(buf, cx, cy, R, s) {
    const c0 = Math.max(0, Math.floor(cx - R)), c1 = Math.min(cols - 1, Math.ceil(cx + R));
    const r0 = Math.max(0, Math.floor(cy - R)), r1 = Math.min(rows - 1, Math.ceil(cy + R));
    const R2 = R * R;
    for (let r = r0; r <= r1; r++) {
      const dy = r + .5 - cy;
      for (let c = c0; c <= c1; c++) {
        const dx = c + .5 - cx, d2 = dx * dx + dy * dy;
        if (d2 >= R2) continue;
        const f = 1 - d2 / R2, v = s * f * f, i = r * cols + c;
        if (v > buf[i]) buf[i] = v;
      }
    }
  }

  function ring(buf, p, age, r0) {
    const k = age / p.life;
    const radius = age * p.speed / cell, width = p.width / cell;
    const fade = (1 - k) ** 1.6;
    const cx = p.x / cell, cy = p.y / cell - r0;
    const lo = Math.max(0, radius - width), hi = radius + width;
    const ra = Math.max(0, Math.floor(cy - hi)), rb = Math.min(rows - 1, Math.ceil(cy + hi));
    const ca = Math.max(0, Math.floor(cx - hi)), cb = Math.min(cols - 1, Math.ceil(cx + hi));
    for (let r = ra; r <= rb; r++) {
      const dy = r + .5 - cy;
      for (let c = ca; c <= cb; c++) {
        const dx = c + .5 - cx, d = Math.sqrt(dx * dx + dy * dy);
        if (d < lo || d > hi) continue;
        const v = (1 - Math.abs(d - radius) / width) * fade, i = r * cols + c;
        if (v > buf[i]) buf[i] = v;
      }
    }
  }

  function frame(ms) {
    requestAnimationFrame(frame);
    if (document.hidden || !img) return;
    const t = ms / 1000;
    const motion = reduce.matches ? 0 : 1;
    const sy = scrollY;
    const r0 = Math.floor(sy / cell);
    layer.style.transform = `translate3d(0,${-(sy - r0 * cell)}px,0)`;

    acc.fill(0); tint.fill(0);
    while (trail.length && t - trail[0].t > TRAIL_LIFE) trail.shift();
    for (const p of trail) {
      const k = (t - p.t) / TRAIL_LIFE;
      stamp(acc, p.x / cell, p.y / cell - r0, 2.6 + k * 2.6, (1 - k) ** 2 * .85);
    }
    if (pointer.inside) stamp(acc, pointer.x / cell, (pointer.y + sy) / cell - r0, 3.4, .9);
    for (let n = pulses.length - 1; n >= 0; n--) {
      const p = pulses[n], age = t - p.t;
      if (age > p.life) { pulses.splice(n, 1); continue; }
      ring(p.green ? tint : acc, p, age, r0);
    }

    const boot = Math.min(1, (t - born) / 1.5);
    const data = img.data;
    for (let r = 0; r < rows; r++) {
      const pr = r0 + r;
      const wave = Math.sin(pr * .07 + t * .2) * 2;
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c, h = hash(c, pr);
        let L = 10 + h * 11 + motion * 3.4 * Math.sin(c * .19 + t * .55 + wave);
        if (h > .986) L += 70 * Math.max(0, Math.sin(t * (.4 + (h * 977 % 1) * .8) + h * 90)) ** 14 * motion;

        const bay = BAYER[(c & 3) + ((pr & 3) << 2)];
        const a = acc[i];
        const q = a > 0 ? Math.floor(Math.min(a, 1) * 5 + bay) / 5 : 0;

        L += q * 128;

        if (boot < 1) {                               // power-on sweep, top-left to bottom-right
          const front = boot * 1.8 - (c / cols) * .5 - (r / rows) * .3;
          L = front <= 0 ? 0 : front < .14 ? L + 90 * (1 - front / .14) * (bay > .5 ? 1 : .4) : L;
        }

        const g = tint[i];
        const gq = g > 0 ? Math.floor(Math.min(g, 1) * 4 + bay) / 4 : 0;
        const j = i * 4;
        data[j] = L + (SIGNAL[0] - L) * gq;
        data[j + 1] = L + (SIGNAL[1] - L) * gq;
        data[j + 2] = L + (SIGNAL[2] - L) * gq;
        data[j + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  addEventListener('pointermove', e => {
    pointer.x = e.clientX; pointer.y = e.clientY; pointer.inside = e.pointerType === 'mouse';
    const x = e.clientX, y = e.clientY + scrollY;
    if (!last || Math.hypot(x - last.x, y - last.y) > cell * .7) {
      last = {x, y, t: performance.now() / 1000};
      trail.push(last);
      if (trail.length > 80) trail.shift();
    }
  }, {passive: true});
  document.documentElement.addEventListener('pointerleave', () => { pointer.inside = false; });
  addEventListener('blur', () => { pointer.inside = false; });
  addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    api.pulse(e.clientX, e.clientY, {speed: 520, life: 1.1, width: 34});
  }, {passive: true});

  addEventListener('resize', resize);

  const api = {
    /** A ring that spreads from a point on screen. green: the "answer ready" color. */
    pulse(clientX, clientY, {speed = 600, life = 1.4, width = 40, green = false} = {}) {
      pulses.push({x: clientX, y: clientY + scrollY, t: performance.now() / 1000, speed, life, width, green});
      if (pulses.length > 12) pulses.shift();
    },
  };

  resize();
  requestAnimationFrame(frame);
  return api;
}
