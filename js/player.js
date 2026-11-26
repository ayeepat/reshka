// Home page: the practice test plays itself like a screen recording. A cursor presses «?»,
// waits for the answer, opens the eye, reads, presses «Далее» — and starts over.
// The steps under it light up in the same order, so the loop explains itself.

const wait = ms => new Promise(r => setTimeout(r, ms));

export function createPlayer(root, demo) {
  const screen = root.querySelector('[data-el="browser"]');
  const cursor = root.querySelector('[data-el="cursor"]');
  const segs = [...root.querySelectorAll('[data-seg]')];
  let visible = false, wake = null, answered = null, resolveAnswer = null;

  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && wake) { wake(); wake = null; }
  }, {threshold: .35}).observe(root);
  const onScreen = () => visible && !document.hidden ? Promise.resolve() : new Promise(r => { wake = r; });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && visible && wake) { wake(); wake = null; } });

  function seg(n, ms = 0) {
    segs.forEach((s, i) => {
      s.classList.toggle('is-now', i === n);
      s.classList.toggle('is-done', i < n);
      s.style.setProperty('--d', (i === n ? ms : 0) + 'ms');
    });
  }

  const at = {x: 0, y: 0};
  function place(x, y, ms) {
    cursor.style.transitionDuration = ms + 'ms';
    cursor.style.transform = `translate(${x}px, ${y}px)`;
    at.x = x; at.y = y;
  }
  async function moveTo(el) {
    const s = screen.getBoundingClientRect(), r = el.getBoundingClientRect();
    const x = r.left - s.left + r.width * .55, y = r.top - s.top + r.height * .6;
    const ms = Math.min(900, 380 + Math.hypot(x - at.x, y - at.y) * .9);
    place(x, y, ms);
    await wait(ms + 120);
  }
  async function click() {
    cursor.classList.add('is-click');
    await wait(170);
    cursor.classList.remove('is-click');
  }

  async function loop() {
    const s = screen.getBoundingClientRect();
    place(s.width * .45, s.height * .7, 0);
    for (;;) {
      await onScreen();
      seg(0, 1100);
      await moveTo(demo.el.go); await click();
      answered = new Promise(r => { resolveAnswer = r; });
      demo.solve();
      seg(1, 2600);
      await answered; await wait(700);
      await onScreen();
      seg(2, 3300);
      await moveTo(demo.el.eye); await click();
      demo.reveal();
      await wait(2600);
      seg(3, 1200);
      await moveTo(demo.el.next); await click();
      demo.advance();
      await wait(900);
    }
  }
  loop();

  return {
    /** Called by the demo engine's events. */
    event(name) { if (name === 'answer') resolveAnswer?.(); },
  };
}
