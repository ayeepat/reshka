// Light hints on the practice test: a green ring and a small "press here" tip on whatever is
// next — «?», then the eye, then «Далее». Nothing is darkened or blocked: the visitor can press
// anything at any time, and the hint simply moves to the next sensible thing.

const ORDER = ['go', 'eye', 'next'];

export function createGuide(root, demo) {
  const ring = root.querySelector('.guide-ring');
  const tip = root.querySelector('.guide-tip');
  const browser = root.querySelector('[data-el="browser"]');
  const steps = [...document.querySelectorAll('.guide-steps [data-step]')];
  const duoBtn = document.querySelector('[data-mode="duo"]');
  const hint = document.getElementById('keysHint');
  const hintIdle = hint?.textContent;
  let keys = null, loops = 0, triedDuo = false;

  function target() {
    if (demo.hidden) return null;
    switch (demo.state) {
      case 'idle': return ['go', 'Нажмите «?»'];
      case 'solved': return ['eye', 'Нажмите на глаз'];
      case 'revealed': return ['next', 'Нажмите «Далее»'];
      default: return null;   // solving: let it work
    }
  }

  function update() {
    const t = target();
    const now = t ? ORDER.indexOf(t[0]) : demo.state === 'solving' ? 0 : -1;
    steps.forEach((s, i) => { s.classList.toggle('is-now', i === now); s.classList.toggle('is-done', i < now); });
    keys?.guide(t?.[0] === 'go');
    if (hint) {
      hint.classList.toggle('is-go', t?.[0] === 'go');
      if (!hint.classList.contains('is-hit')) hint.textContent = t?.[0] === 'go' ? 'Или нажмите Ctrl + Shift + 9 на своей клавиатуре' : hintIdle;
    }
    duoBtn?.classList.toggle('is-hint', loops >= 2 && !triedDuo);
    if (!t) { ring.classList.remove('is-on'); tip.classList.remove('is-on'); return; }

    const el = demo.el[t[0]];
    const R = root.getBoundingClientRect(), r = el.getBoundingClientRect(), B = browser.getBoundingClientRect();
    const pad = r.width < 40 ? 5 : 6;
    ring.style.transform = `translate(${r.left - R.left - pad}px, ${r.top - R.top - pad}px)`;
    ring.style.width = r.width + pad * 2 + 'px';
    ring.style.height = r.height + pad * 2 + 'px';
    ring.classList.add('is-on');

    tip.textContent = t[1];
    const w = tip.offsetWidth, h = tip.offsetHeight;
    const cx = r.left - R.left + r.width / 2;
    const left = Math.max(8, Math.min(R.width - w - 8, cx - w / 2));
    // below the target, unless that would leave the test page; then above it
    const below = r.bottom + 14 + h < B.bottom - 6;
    const top = below ? r.bottom - R.top + 14 : r.top - R.top - h - 14;
    tip.classList.toggle('is-above', !below);
    tip.style.transform = `translate(${left}px, ${top}px)`;
    tip.style.setProperty('--ax', Math.max(14, Math.min(w - 14, cx - left)) + 'px');
    tip.classList.add('is-on');
  }

  let queued = false;
  const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; update(); }); } };
  new ResizeObserver(schedule).observe(root);
  addEventListener('resize', schedule);
  duoBtn?.addEventListener('click', () => { triedDuo = true; schedule(); });
  schedule();

  return {
    event(name) {
      if (name === 'next') loops++;
      schedule();
      setTimeout(schedule, 260);   // after the panel finishes resizing
    },
    attachKeys(k) { keys = k; schedule(); },
  };
}
