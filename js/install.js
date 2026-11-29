// Install page: Chrome / Yandex Browser tabs and the store link. The "send it to yourself"
// note for phones lives in main.js, shared with the home page.

export function startInstall(say) {
  const tabs = [...document.querySelectorAll('.seg-browser [role="tab"]')];
  function select(tab) {
    for (const t of tabs) {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    }
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t));
    t.addEventListener('keydown', e => {
      const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!step) return;
      const to = tabs[(i + step + tabs.length) % tabs.length];
      select(to); to.focus();
    });
  });
  select(/YaBrowser/.test(navigator.userAgent) ? tabs[1] : tabs[0]);

  const store = document.body.dataset.store;
  for (const a of document.querySelectorAll('[data-store-link]')) {
    if (store) { a.href = store; a.target = '_blank'; a.rel = 'noopener'; }
    else a.addEventListener('click', e => { e.preventDefault(); say('Страница в Chrome Web Store скоро откроется'); });
  }
}
