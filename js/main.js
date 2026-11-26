// One script for every page: each part starts only if its markup is on the page.
import {createField} from './field.js';

const $ = s => document.querySelector(s);
const field = createField($('#field'), $('.field-layer'));
const greenPulse = p => field.pulse(p.x, p.y, {green: true, speed: 760, life: 1.7, width: 46});

Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 900))])
  .then(() => requestAnimationFrame(() => document.body.classList.remove('is-booting')));

// ───── nav: solid once scrolled, full-screen menu on small screens ─────
const nav = $('#nav'), burger = $('#burger');
const onScroll = () => nav.classList.toggle('is-solid', scrollY > 24);
addEventListener('scroll', onScroll, {passive: true});
onScroll();
function setMenu(open) {
  nav.classList.toggle('is-open', open);
  document.body.classList.toggle('menu-open', open);
  burger.setAttribute('aria-expanded', String(open));
  burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
}
burger.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
$('#menu').addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); burger.focus(); } });
matchMedia('(min-width: 861px)').addEventListener('change', e => { if (e.matches) setMenu(false); });

// ───── toast ─────
const toast = $('#toast');
let toastTimer = 0;
function say(text) {
  toast.textContent = text;
  toast.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-on'), 2800);
}

// ───── faq: the "?" sculpture ─────
let voxels = null;
if ($('#voxels')) {
  import('./voxel.js')
    .then(({createVoxels}) => { voxels = createVoxels($('#voxels'), {onAnswer: greenPulse, caption: $('#heroState')}); })
    .catch(err => { console.warn('3D is off:', err); $('.faq-art')?.remove(); });
}

// ───── home: the practice test playing itself ─────
if ($('[data-player]')) {
  const [{createDemo}, {createPlayer}] = await Promise.all([import('./demo.js'), import('./player.js')]);
  const root = $('[data-player]');
  let player = null;
  const demo = createDemo(root, {onEvent(name, p) { if (name === 'answer') greenPulse(p); player?.event(name); }});
  player = createPlayer(root, demo);
}

// ───── how: the practice test with light hints, and the keyboard under it ─────
let demo = null, keys = null;
if ($('[data-demo]')) {
  const [{createDemo}, {createGuide}] = await Promise.all([import('./demo.js'), import('./guide.js')]);
  const root = $('[data-demo]');
  let guide = null;
  demo = createDemo(root, {onEvent(name, p) {
    if (name === 'answer') { greenPulse(p); keys?.lit(); }
    guide?.event(name);
  }});
  guide = createGuide(root, demo);
  // the 3D keys only where there is a keyboard and room for them
  if (matchMedia('(min-width: 1080px) and (hover: hover)').matches) {
    import('./keys.js')
      .then(({createKeys}) => createKeys($('#keycaps'), {onCombo: run, hint: $('#keysHint')}))
      .then(k => { keys = k; guide.attachKeys(k); })
      .catch(err => { console.warn('3D keys are off:', err); $('.keys-stage').hidden = true; });
  }
}

// ───── home: small loops that show each feature at work ─────
if ($('[data-viz]')) import('./features.js').then(({startFeatures}) => startFeatures());

// ───── install ─────
if ($('.seg-browser')) import('./install.js').then(({startInstall}) => startInstall(say));

// ───── hotkeys: Ctrl+Shift+9 solves, Ctrl+Shift+8 hides the panel, wherever there is something to show ─────
function run(action) {
  if (demo) { if (action === 'toggle') demo.toggle(); else demo.solve(); return; }
  if (voxels && action === 'solve') voxels.solve();
}
const kbds = name => document.querySelectorAll(`kbd[data-key="${name}"]`);
const keyName = e => e.key === 'Control' || e.key === 'Meta' ? 'ctrl' : e.key === 'Shift' ? 'shift' : e.code === 'Digit9' ? '9' : e.code === 'Digit8' ? '8' : null;
addEventListener('keydown', e => {
  const name = keyName(e);
  if (name) kbds(name).forEach(k => k.classList.add('is-down'));
  if (e.repeat || !(e.ctrlKey || e.metaKey) || !e.shiftKey || e.altKey) return;
  if (e.code === 'Digit9') { e.preventDefault(); keys?.play('9'); run('solve'); }
  if (e.code === 'Digit8') { e.preventDefault(); keys?.play('8'); run('toggle'); }
});
addEventListener('keyup', e => { const name = keyName(e); if (name) kbds(name).forEach(k => k.classList.remove('is-down')); });
addEventListener('blur', () => document.querySelectorAll('kbd.is-down').forEach(k => k.classList.remove('is-down')));

// ───── pricing ─────
const periodBtns = document.querySelectorAll('[data-period]');
for (const b of periodBtns) b.addEventListener('click', () => {
  const p = b.dataset.period;
  periodBtns.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  for (const el of document.querySelectorAll('.plan .amount, .plan .per')) {
    el.textContent = el.dataset[p];
    el.classList.remove('is-flip'); void el.offsetWidth; el.classList.add('is-flip');
  }
});
// checkout is not connected yet
for (const a of document.querySelectorAll('[data-plan]')) a.addEventListener('click', e => {
  e.preventDefault();
  say('Оплата подключается — скоро здесь будет ссылка');
});
