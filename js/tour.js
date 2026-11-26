// The tutorial on the practice test. As the visitor scrolls, the step in view becomes active and
// a spotlight on the test points at what that step is about. Each step ticks itself off when the
// visitor actually does it (or presses the step's "do it for me" button).

const TARGETS = {
  go: () => document.getElementById('ppGo'),
  answers: () => document.querySelector('.otp-card'),
  eye: () => document.getElementById('ppEye'),
  next: () => document.getElementById('otpNext'),
  panel: () => document.querySelector('.pp-card'),
};

export function createTour(demo) {
  const steps = [...document.querySelectorAll('.tstep')];
  const stage = document.getElementById('stage');
  const otp = document.getElementById('otp');
  const spot = document.getElementById('spot');
  const done = new Set();
  let active = -1;

  const wide = matchMedia('(min-width: 1080px)');
  // the line a step has to cross to become the current one
  function anchor() {
    if (wide.matches) return innerHeight * .5;
    const bottom = stage.getBoundingClientRect().bottom;
    return bottom + (innerHeight - bottom) * .35;
  }

  function pick() {
    const line = anchor();
    let n = 0;
    steps.forEach((s, i) => { if (s.getBoundingClientRect().top <= line) n = i; });
    if (n !== active) {
      active = n;
      steps.forEach((s, i) => s.classList.toggle('is-active', i === n));
      // the Duo step needs the panel back if it was hidden in the step before
      if (steps[n].dataset.done === 'duo' && demo.hidden) demo.toggle();
      place();
    }
  }

  function place() {
    const step = steps[active];
    const el = step && TARGETS[step.dataset.target]?.();
    if (!el) { spot.classList.remove('is-on'); return; }
    const o = otp.getBoundingClientRect(), r = el.getBoundingClientRect();
    const pad = r.width < 40 ? 4 : 6;
    spot.style.transform = `translate(${r.left - o.left - pad}px, ${r.top - o.top - pad}px)`;
    spot.style.width = r.width + pad * 2 + 'px';
    spot.style.height = r.height + pad * 2 + 'px';
    spot.classList.add('is-on');
  }

  function mark(name) {
    done.add(name);
    for (const s of steps) s.classList.toggle('is-done', done.has(s.dataset.done));
    requestAnimationFrame(place);
  }

  const acts = {
    solve: () => demo.solve(),
    answer: () => demo.solve(),
    reveal: () => demo.reveal(),
    next: () => demo.advance(),
    hide: () => demo.toggle(),
    duo: () => { demo.setDuo(true); demo.solve(); },
  };
  for (const b of document.querySelectorAll('[data-act]')) b.addEventListener('click', () => acts[b.dataset.act]?.());

  steps.forEach((s, i) => s.querySelector('.tstep-next')?.addEventListener('click', () => {
    const to = steps[i + 1];
    if (!to) return;
    const offset = wide.matches ? innerHeight * .3 : stage.getBoundingClientRect().bottom + 12;
    scrollTo({top: to.getBoundingClientRect().top + scrollY - offset, behavior: 'smooth'});
  }));

  let queued = false;
  const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; pick(); place(); }); } };
  addEventListener('scroll', schedule, {passive: true});
  addEventListener('resize', schedule);
  new ResizeObserver(schedule).observe(otp);
  pick(); place();

  return {
    /** Demo events: solve, answer, reveal, next, hide, show, duo. */
    event(name) {
      if (name === 'show') return requestAnimationFrame(place);
      mark(name);
    },
  };
}
