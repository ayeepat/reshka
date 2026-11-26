// The practice test: a page that looks like OnlineTestPad with the extension's panel on its ad
// block. It plays the real flow — "?" fades while solving, the answer is filled in, a green dot
// appears on the eye, the eye unfolds the solution, and only the visitor presses «Далее».
// Every step is reported through onEvent, so the tutorial can follow along. No network involved.

const QUESTIONS = [
  {type: 'radio', q: 'Сколько единиц в двоичной записи числа 113?', options: ['3', '4', '5', '6'], pick: [1],
    work: '113 = 64+32+16+1 = 1110001₂ → единиц: 4', answer: '4', ms: [2300, 3100]},
  {type: 'check', q: 'Отметьте все простые числа.', options: ['21', '23', '27', '29'], pick: [1, 3],
    work: '21 = 3·7, 27 = 3³ → простые: 23, 29', answer: '23; 29', ms: [2600, 3500]},
  {type: 'number', q: 'Поезд идёт со скоростью 72 км/ч. Сколько это метров в секунду?', unit: 'м/с', value: '20',
    work: '72 · 1000 / 3600 = 20', answer: '20', ms: [1900, 2700]},
  {type: 'select', q: 'В каком году основан Санкт-Петербург?', options: ['1698', '1703', '1712', '1721'], value: '1703',
    work: 'Заложен Петром I 27 мая 1703 г.', answer: '1703', ms: [2100, 2900]},
];
const FIRST = 'Sol', SECOND = 'Flash';
const secs = ms => (ms / 1000).toFixed(1).replace('.', ',') + ' с';

export function createDemo(root, {onEvent = () => {}} = {}) {
  const $ = name => root.querySelector(`[data-el="${name}"]`);
  const qEl = $('q'), aEl = $('answers'), next = $('next');
  const num = $('num'), bar = $('bar'), count = $('count');
  const pp = $('pp'), eye = $('eye'), go = $('go'), out = $('out');
  const led = $('led'), stateEl = $('state'), timeEl = $('time');
  const modeBtns = [...document.querySelectorAll('[data-mode]')];

  const uid = Math.random().toString(36).slice(2, 7);
  let index = 0, state = 'idle', duo = false, reveal = false, view = 0;
  let result = null, run = 0, ticker = 0, started = 0;

  function status(text, kind = '', time = '') {
    if (!stateEl) return;
    stateEl.textContent = text;
    led.className = 'led' + (kind ? ' is-' + kind : '');
    timeEl.textContent = time;
  }

  function renderQuestion() {
    const Q = QUESTIONS[index % QUESTIONS.length];
    const n = 3 + index % 10;
    num.textContent = n; count.textContent = `${n} из 12`; bar.style.width = (n / 12 * 100) + '%';
    qEl.textContent = Q.q;
    aEl.replaceChildren();
    if (Q.type === 'radio' || Q.type === 'check') {
      Q.options.forEach((o, i) => {
        const label = document.createElement('label');
        label.className = 'opt';
        label.innerHTML = `<input type="${Q.type === 'radio' ? 'radio' : 'checkbox'}" name="otp-${uid}" value="${i}"><span class="ind ${Q.type === 'radio' ? 'rb' : 'cb'}"></span><span></span>`;
        label.lastChild.textContent = o;
        label.firstChild.addEventListener('change', syncOptions);
        aEl.append(label);
      });
    } else {
      const wrap = document.createElement('div');
      wrap.className = 'otp-input';
      if (Q.type === 'number') {
        wrap.innerHTML = '<input type="text" inputmode="numeric" aria-label="Ответ" placeholder="Ответ"><span></span>';
        wrap.lastChild.textContent = Q.unit;
      } else {
        wrap.innerHTML = '<select aria-label="Ответ"><option value="">— выберите —</option></select>';
        for (const o of Q.options) wrap.firstChild.add(new Option(o, o));
      }
      aEl.append(wrap);
    }
  }
  function syncOptions() {
    for (const label of aEl.querySelectorAll('.opt')) label.classList.toggle('is-on', label.firstChild.checked);
  }

  function fill(Q) {
    if (Q.pick) {
      const labels = [...aEl.querySelectorAll('.opt')];
      labels.forEach((l, i) => { l.firstChild.checked = Q.pick.includes(i); });
      syncOptions();
      Q.pick.forEach((i, k) => setTimeout(() => labels[i].classList.add('is-filled'), k * 120));
    } else {
      const field = aEl.querySelector('input, select');
      field.value = Q.value;
      field.classList.add('is-filled');
    }
  }

  function renderPanel() {
    go.disabled = state === 'solving';
    eye.classList.toggle('dot', !!result);
    eye.setAttribute('aria-expanded', String(reveal));
    eye.setAttribute('aria-label', reveal ? 'Скрыть решение' : 'Показать решение');
    out.hidden = !(reveal && result);
    out.replaceChildren();
    if (!reveal || !result) return;
    const line = (cls, text) => { const d = document.createElement('div'); d.className = cls; d.textContent = text; return d; };
    if (result.twin) {
      const row = document.createElement('div');
      row.className = 'pp-sw';
      const tab = (i, text, title) => {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = text; b.title = title;
        b.className = view === i ? 'on' : '';
        b.addEventListener('click', () => { if (!b.classList.contains('wait') && view !== i) { view = i; renderPanel(); } });
        return row.appendChild(b);
      };
      tab(0, FIRST, `Ответил первым · ${secs(result.ms)}`);
      const t = result.twin;
      const b = tab(1, SECOND, t.pending ? 'Ещё думает…' : `Ответил · ${secs(t.ms)} · ответы совпали`);
      if (t.pending) { b.classList.add('wait'); b.append('…'); }
      else {
        const i = document.createElement('i'); i.className = 'ok'; i.textContent = '✓'; b.append(i);
        if (t.lit) { b.classList.add('lit'); t.lit = false; }
      }
      out.append(row);
    }
    out.append(line('pp-a', 'Ответ: ' + result.answer));
    out.append(line('pp-w', result.work));
    if (view === 1) out.append(line('pp-n', 'Не вписан — для сверки.'));
  }

  // like the extension, solving also works with the panel hidden: the answer is filled in silently
  function solve() {
    if (state === 'solving') return false;
    if (state !== 'idle') { reset(false); }
    const Q = QUESTIONS[index % QUESTIONS.length];
    state = 'solving'; reveal = false; view = 0; result = null;
    started = performance.now();
    status('Решает…', 'busy', '0,0 с');
    renderPanel();
    onEvent('solve');
    clearInterval(ticker);
    if (timeEl) ticker = setInterval(() => { timeEl.textContent = secs(performance.now() - started); }, 100);
    const mine = ++run;
    setTimeout(() => {
      if (mine !== run) return;
      clearInterval(ticker);
      fill(Q);
      state = 'solved';
      result = {answer: Q.answer, work: Q.work, ms: Q.ms[0], twin: duo ? {pending: true} : null};
      status(duo ? 'Ответ отмечен, вторая модель думает' : 'Ответ отмечен', 'done', secs(Q.ms[0]));
      renderPanel();
      const r = (pp.classList.contains('is-hidden') ? aEl : eye).getBoundingClientRect();
      onEvent('answer', {x: r.left + r.width / 2, y: r.top + r.height / 2});
      if (duo) setTimeout(() => {
        if (mine !== run || !result) return;
        result.twin = {pending: false, ms: Q.ms[1], lit: true};
        status(`${SECOND} ответил так же ✓`, 'done', secs(Q.ms[1]));
        renderPanel();
        onEvent('duo');
      }, Q.ms[1] - Q.ms[0]);
    }, Q.ms[0]);
    return true;
  }

  function reset(nextQuestion) {
    run++; clearInterval(ticker);
    if (nextQuestion) index++;
    state = 'idle'; result = null; reveal = false; view = 0;
    renderQuestion(); renderPanel();
    status('Ждёт вопроса');
  }

  function setReveal(open) {
    if (!result) return false;
    reveal = open; view = 0; renderPanel();
    if (open) onEvent('reveal');
    return true;
  }

  function setDuo(on) {
    duo = on;
    modeBtns.forEach(x => x.setAttribute('aria-pressed', String((x.dataset.mode === 'duo') === on)));
    if (state !== 'solving') reset(false);
  }

  go.addEventListener('click', solve);
  eye.addEventListener('click', () => setReveal(!reveal));
  next.addEventListener('click', () => { reset(true); onEvent('next'); });
  for (const b of modeBtns) b.addEventListener('click', () => setDuo(b.dataset.mode === 'duo'));

  renderQuestion(); renderPanel();
  return {
    solve,
    reveal: () => setReveal(true) || (solve(), false),
    advance() { reset(true); onEvent('next'); },
    setDuo,
    toggle() {
      const hidden = pp.classList.toggle('is-hidden');
      onEvent(hidden ? 'hide' : 'show');
      return !hidden;
    },
    get hidden() { return pp.classList.contains('is-hidden'); },
    get solved() { return !!result; },
    get state() { return state === 'solved' && reveal ? 'revealed' : state; },
    el: {go, eye, next, pp, answers: aEl},
  };
}
