#!/usr/bin/env python3
"""Writes every page of the site. The pages share one head, nav and footer, so edit the text
here and run `python3 build.py` from this folder. Links are relative, so the same files work
on GitHub Pages (a sub-folder) and on a domain of their own."""
import pathlib

ROOT = pathlib.Path(__file__).parent
ORIGIN = 'https://ayeepat.github.io/reshka'   # change to https://reshka.app once the domain points here
STORE_URL = ''                                 # the Chrome Web Store listing, once it is published

NAV = [('how/', 'Как работает'), ('install/', 'Установка'), ('faq/', 'Вопросы')]
EYE = ('<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" '
       'stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/>'
       '<circle cx="12" cy="12" r="3"/></svg>')
CURSOR = ('<span class="cursor" data-el="cursor" aria-hidden="true"><svg viewBox="0 0 20 24"><path d="M2 2v17l4.6-4.3 '
          '3.2 7.3 3.3-1.4-3.2-7.2H16z" fill="#fff" stroke="#000" stroke-width="1.5" stroke-linejoin="round"/></svg></span>')


def combo(digit):
    return (f'<span class="combo"><kbd data-key="ctrl">Ctrl</kbd><i>+</i><kbd data-key="shift">Shift</kbd>'
            f'<i>+</i><kbd data-key="{digit}">{digit}</kbd></span>')


def web_shortcuts():
    return f'''<section class="section" id="web-shortcuts" aria-labelledby="web-keys-title">
    <div class="wrap">
      <h2 id="web-keys-title" class="sec-title">Клавиши Reshka для веб-страниц</h2>
      <p class="sec-sub">В версии для обычных сайтов все три команды работают прямо во вкладке. На Windows удерживайте Ctrl и Shift, на Mac — Control (⌃) и Shift. Затем нажмите цифру в верхнем ряду.</p>
      <dl class="combos">
        <div><dt>{combo(9)}</dt><dd>Решить по снимку экрана. Одного нажатия достаточно, чтобы прочитать вопросы, которые сейчас видны во вкладке.</dd></div>
        <div><dt>{combo(8)}</dt><dd>Показать ответ на странице. Повторное нажатие скроет его.</dd></div>
        <div><dt>{combo(7)}</dt><dd>Решить в выбранной области. Обведите вопрос мышью и отпустите кнопку. С клавиатуры выберите два угла стрелками и подтвердите каждый клавишей Enter. Esc отменяет выделение.</dd></div>
      </dl>
    </div>
  </section>'''


def try_press():
    """The way into the demo: a raised green key-like button, with a small sign that says to press it."""
    return ('<div class="try"><a class="press" href="{p}how/" data-press>'
            '<span class="press-edge" aria-hidden="true"></span>'
            '<span class="press-face">Попробовать демо <i aria-hidden="true">→</i></span></a>'
            '<span class="press-tip" aria-hidden="true">Нажмите — бесплатно и без установки</span></div>')


def send_note(text):
    """Shown only on phones (main.js unhides it): Reshka runs on a computer, so offer to send the link there."""
    return (f'<div class="phone-note" data-send hidden>\n      <p>{text}</p>\n'
            '      <button class="btn btn-sm" type="button"><span>Отправить ссылку</span></button>\n    </div>')


def mock_test(player=False):
    """The practice test page with the extension's panel on its ad block."""
    return f'''<div class="browser" data-el="browser">
        <div class="browser-bar">
          <span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>
          <span class="url"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 7V5a3.5 3.5 0 0 1 7 0v2M3.5 7h9v7h-9z" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>onlinetestpad.com/ru/testview/…</span>
        </div>
        <div class="otp">
          <div class="otp-main">
            <div class="otp-progress">
              <span class="otp-num" data-el="num">3</span>
              <span class="otp-bar"><i data-el="bar"></i></span>
              <span class="otp-count" data-el="count">3 из 12</span>
            </div>
            <div class="otp-card">
              <p class="otp-q" data-el="q">Сколько единиц в двоичной записи числа 113?</p>
              <div class="otp-answers" data-el="answers"></div>
            </div>
          </div>
          <button class="otp-next" data-el="next" type="button">Далее</button>
          <div class="otp-ads" aria-hidden="true">
            <div class="otp-ad"><span class="otp-ad-lbl">Реклама</span><span class="sk sk-img"></span><span class="sk"></span><span class="sk sk-short"></span></div>
            <div class="otp-ad otp-ad-2"><span class="otp-ad-lbl">Реклама</span><span class="sk"></span><span class="sk sk-short"></span></div>
          </div>
          <div class="pp" data-el="pp">
            <div class="pp-card">
              <div class="pp-head">
                <span class="pp-lbl">Реклама</span>
                <button class="pp-eye" data-el="eye" type="button" aria-label="Показать решение" aria-expanded="false">{EYE}</button>
                <button class="pp-go" data-el="go" type="button" aria-label="Решить вопрос">?</button>
              </div>
              <div class="pp-out" data-el="out" hidden></div>
            </div>
          </div>
        </div>{CURSOR if player else ''}
      </div>'''


def page(path, title, desc, body, cta=None, body_class=''):
    depth = path.count('/')
    p = '../' * depth                     # prefix from this page back to the site root
    home = p or './'
    logo = f'<img class="brand-mark" src="{p}img/reshka-logo.svg" width="32" height="32" alt="">'
    cur = ' aria-current="page"'
    links = '\n'.join(f'    <a href="{p}{href}"{cur if href == path else ""}>{name}</a>' for href, name in NAV)
    foot_links = ''.join(f'<a href="{p}{href}">{name}</a>' for href, name in NAV + [('pricing/', 'Тарифы')])
    band = ''
    if cta:
        head, text, action, more = cta
        if action == 'try':
            act = try_press()
        else:
            label, href = action
            extra = f'<a class="text-link" href="{p}{more[1]}">{more[0]} <span aria-hidden="true">→</span></a>' if more else ''
            act = f'<div class="band-actions"><a class="btn btn-go" href="{p}{href}"><span>{label}</span></a>{extra}</div>'
        band = f'''
<section class="band{' band-try' if action == 'try' else ''}">
  <div class="wrap band-inner">
    <div>
      <h2>{head}</h2>
      <p>{text}</p>
    </div>
    {act}
  </div>
</section>
'''
    html = f'''<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{ORIGIN}/{path}">
<meta name="theme-color" content="#000000">
<meta name="color-scheme" content="dark">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Reshka">
<meta property="og:url" content="{ORIGIN}/{path}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="{ORIGIN}/img/og.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{p}img/reshka-logo.svg" type="image/svg+xml" sizes="any">
<link rel="apple-touch-icon" href="{p}img/apple-touch-icon.png">
<link rel="preload" href="{p}fonts/onest-cyrillic.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="{p}fonts/onest-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{p}css/fonts.css">
<link rel="stylesheet" href="{p}css/style.css">
<script type="importmap">{{"imports":{{"three":"{home}vendor/three/three.min.js","three/addons/":"{home}vendor/three/addons/"}}}}</script>
<script type="module" src="{p}js/main.js"></script>
</head>
<body class="is-booting {body_class}" data-store="{STORE_URL}">

<div class="field" aria-hidden="true">
  <div class="field-layer"><canvas id="field"></canvas><div class="field-grid"></div></div>
</div>

<a class="skip" href="#main">К содержанию</a>

<header class="nav" id="nav">
  <a class="brand" href="{home}" aria-label="Reshka — на главную">{logo}<span>Reshka</span></a>
  <nav class="menu" id="menu" aria-label="Разделы">
{links}
    <a class="btn btn-go menu-cta" href="{p}pricing/"><span>Тарифы от 390 ₽</span></a>
  </nav>
  <a class="btn btn-go nav-cta" href="{p}pricing/"{cur if path == 'pricing/' else ""}><span>Тарифы от 390 ₽</span></a>
  <button class="burger" id="burger" type="button" aria-expanded="false" aria-controls="menu" aria-label="Открыть меню"><i></i><i></i><i></i></button>
</header>

<main id="main">
{body.replace('{p}', p)}
</main>
{band.strip() and band.replace('{p}', p)}
<footer class="foot">
  <div class="wrap foot-grid">
    <div class="foot-brand">
      <a class="brand" href="{home}">{logo}<span>Reshka</span></a>
      <p>Тесты OnlineTestPad решаются сами. Расширение для Chrome и Яндекс Браузера.</p>
    </div>
    <nav class="foot-nav" aria-label="Разделы в подвале">{foot_links}</nav>
  </div>
  <p class="wrap foot-base">© 2026 Reshka</p>
</footer>

<div class="toast" id="toast" role="status" aria-live="polite"></div>
</body>
</html>
'''
    out = ROOT / path / 'index.html'
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(html)
    print('wrote', out.relative_to(ROOT))


# ───────────── home: what it is, the 3D "?" doing its job, the way into the demo ─────────────
page('', 'Reshka — тесты OnlineTestPad решаются сами',
     'Расширение для Chrome и Яндекс Браузера. Нажмите Ctrl+Shift+9 на вопросе OnlineTestPad — Reshka отметит ответ и покажет решение.',
     body_class='is-home',
     cta=('Попробуйте, прежде чем платить', 'Тренировочный тест прямо на сайте: «?», глаз, «Далее». Минута, без установки.', 'try', None),
     body=f'''
  <section class="hero" aria-labelledby="hero-title">
    <div class="wrap hero-grid">
      <div class="hero-copy">
        <h1 id="hero-title" class="hero-title reveal">Тесты OnlineTestPad решаются сами</h1>
        <p class="lead reveal">Расширение для Chrome и Яндекс Браузера. Нажмите {combo(9)} на&nbsp;вопросе — Reshka отметит ответ в&nbsp;тесте и&nbsp;покажет решение в&nbsp;пару строк.</p>
        <div class="reveal">{try_press()}{send_note('Reshka работает в браузере на компьютере. Отправьте себе ссылку и откройте её там.')}</div>
      </div>
      <div class="hero-art" aria-hidden="true">
        <div class="hero-art-3d" data-glyph="hero"></div>
        <p class="hero-state" id="heroState"><span class="led"></span><span class="hs-text">Вопрос 3 из 12</span><span class="hs-time"></span></p>
      </div>
    </div>
  </section>

  <section class="section watch" aria-labelledby="watch-title">
    <div class="wrap watch-grid">
      <div class="watch-copy">
        <h2 id="watch-title" class="sec-title">Так это выглядит на&nbsp;тесте</h2>
        <p class="sec-sub">Три нажатия на вопрос: «?», глаз, «Далее». Это запись — в демо всё можно нажать самому.</p>
        <a class="text-link text-go" href="{{p}}how/">Открыть демо <span aria-hidden="true">→</span></a>
      </div>
      <figure class="player" data-player>
        <div class="player-screen" inert>
      {mock_test(player=True)}
        </div>
        <figcaption class="player-steps">
          <span data-seg="0"><i></i>Нажимаем «?»</span>
          <span data-seg="1"><i></i>Ответ отмечен</span>
          <span data-seg="2"><i></i>Открываем решение</span>
          <span data-seg="3"><i></i>Жмём «Далее»</span>
        </figcaption>
      </figure>
    </div>
  </section>

  {web_shortcuts()}

  <section class="section features" aria-labelledby="features-title">
    <div class="wrap">
      <h2 id="features-title" class="sec-title">Что умеет Reshka</h2>
    </div>
    <div class="wrap tiles">
      <article class="tile t-fields" data-viz="fields">
        <div class="viz viz-fields" aria-hidden="true">
          <span class="f-radio"><i></i></span>
          <span class="f-check"><i></i></span>
          <span class="f-text"><b data-type="Пётр I"></b></span>
          <span class="f-num"><b data-type="20"></b></span>
          <span class="f-select"><b data-type="1703"></b><svg viewBox="0 0 10 6"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></span>
        </div>
        <h3>Заполняет любые поля</h3>
        <p>Кружки, галочки, текст, числа и выпадающие списки.</p>
      </article>
      <article class="tile t-formula" data-viz="formula">
        <div class="viz viz-formula" aria-hidden="true"><canvas width="96" height="28"></canvas><span class="scan"></span></div>
        <h3>Читает формулы на картинках</h3>
        <p>Изображения из вопроса уходят вместе с текстом.</p>
      </article>
      <article class="tile t-work" data-viz="work">
        <div class="viz viz-work" aria-hidden="true">
          <p class="w-ans">Ответ: 4</p>
          <p class="w-line" data-type="113 = 64+32+16+1 = 1110001₂ → единиц: 4"></p>
        </div>
        <h3>Показывает решение</h3>
        <p>Одна–три строки шагов — видно, откуда взялся ответ.</p>
      </article>
      <article class="tile t-duo" data-viz="duo">
        <div class="viz viz-duo" aria-hidden="true">
          <span class="duo-a">Sol <em>2,1 с</em></span>
          <span class="duo-b">Flash <em class="wait">…</em><em class="done">3,4 с <b>✓</b></em></span>
        </div>
        <h3>Сверяет две модели</h3>
        <p>В Дуэте вопрос решают две модели: ✓ — ответы совпали, ✗ — разошлись.</p>
      </article>
      <article class="tile t-route" data-viz="route">
        <div class="viz viz-route" aria-hidden="true">
          <svg viewBox="0 0 240 70">
            <rect x="4" y="27" width="16" height="16" class="r-node"/>
            <path d="M20 35 C 70 35, 80 12, 150 12" class="r-path r-dead"/>
            <path d="M20 35 C 70 35, 80 58, 150 58" class="r-path r-live"/>
            <rect class="r-packet" width="6" height="6" x="-3" y="-3" transform="translate(20 35)"/>
            <text x="158" y="16" class="r-txt">сервер A · завис</text>
            <text x="158" y="62" class="r-txt r-on">сервер B · 0,4 с</text>
          </svg>
        </div>
        <h3>Работает без VPN</h3>
        <p>Сама выбирает сервер, который доступен из вашей сети.</p>
      </article>
      <article class="tile t-update" data-viz="update">
        <div class="viz viz-update" aria-hidden="true"><span class="pix ver"><span>2.5.1</span><span>2.5.2</span></span><span class="ver-note">без F5</span></div>
        <h3>Обновляется сама</h3>
        <p>Новые версии приходят без переустановки и перезагрузки страницы.</p>
      </article>
    </div>
  </section>

  <section class="section" aria-labelledby="price-title">
    <div class="wrap teaser">
      <h2 id="price-title" class="sec-title">От 390 ₽ в&nbsp;месяц</h2>
      <div class="teaser-rows">
        <a class="teaser-row" href="{{p}}pricing/"><span class="tr-name">Соло</span><span class="tr-desc">Одна модель на вопрос</span><span class="tr-price">390 ₽/мес</span></a>
        <a class="teaser-row" href="{{p}}pricing/"><span class="tr-name">Дуэт</span><span class="tr-desc">Две модели и сверка ответов</span><span class="tr-price">690 ₽/мес</span></a>
      </div>
      <a class="btn btn-go" href="{{p}}pricing/"><span>Выбрать тариф</span></a>
    </div>
  </section>''')

# ───────────── how: try it yourself, with light hints ─────────────
page('how/', 'Как работает — Reshka',
     'Попробуйте панель Reshka на тренировочном вопросе: «?», глаз, «Далее» — так же, как на настоящем OnlineTestPad.',
     cta=('Понравилось?', 'Установка — около минуты. Пароль приходит после оплаты подписки.', ('Установить Reshka', 'install/'), ('Тарифы', 'pricing/')),
     body=f'''
  <section class="how wrap" aria-labelledby="how-title">
    <div class="how-side">
      <h1 id="how-title" class="page-title page-title-sm">Попробуйте сами</h1>
      <p class="page-sub">Это тренировочный тест с панелью Reshka. Зелёная подсказка показывает, куда нажать.</p>
      <ol class="guide-steps">
        <li data-step="go"><span class="pix">1</span><span>Нажмите «?» на панели<span class="desk-only"> или {combo(9)}</span></span></li>
        <li data-step="eye"><span class="pix">2</span><span>Нажмите на глаз — откроется решение</span></li>
        <li data-step="next"><span class="pix">3</span><span>Нажмите «Далее» — следующий вопрос</span></li>
      </ol>
      <div class="modes">
        <div class="seg" role="group" aria-label="Сколько моделей решает">
          <button type="button" aria-pressed="true" data-mode="solo">Одна модель</button>
          <button type="button" aria-pressed="false" data-mode="duo">Две модели</button>
        </div>
        <p class="modes-note">Две модели решают вопрос вместе и сверяют ответ.</p>
      </div>
    </div>

    <div class="how-main" data-demo>
      {mock_test()}
      <p class="demo-status" role="status" aria-live="polite"><span class="led" data-el="led"></span><span data-el="state">Ждёт вопроса</span><span class="demo-time" data-el="time"></span></p>
      <div class="keys-stage">
        <canvas id="keycaps" role="img" aria-label="Клавиши Ctrl, Shift, 8 и 9. Клик по 9 решает вопрос, по 8 — прячет панель."></canvas>
        <p class="keys-hint" id="keysHint">Можно и клавишами: Ctrl + Shift + 9</p>
      </div>
      <span class="guide-ring" aria-hidden="true"></span>
      <span class="guide-tip" aria-hidden="true"></span>
    </div>
  </section>

  <section class="section" aria-labelledby="combos-title">
    <div class="wrap">
      <h2 id="combos-title" class="sec-title">Клавиши в демо OnlineTestPad</h2>
      <dl class="combos">
        <div><dt>{combo(9)}</dt><dd>Решить вопрос. Работает и при спрятанной панели: ответ отметится молча.</dd></div>
        <div><dt>{combo(8)}</dt><dd>Спрятать панель и вернуть обратно. Ответ при этом не теряется.</dd></div>
        <div><dt><span class="dt-mac">На Mac</span></dt><dd>Control вместо Ctrl. Занятое сочетание меняется в chrome://extensions/shortcuts.</dd></div>
      </dl>
    </div>
  </section>

  {web_shortcuts()}''')

# ───────────── install ─────────────
def mock_dialog():
    return ('<figure class="mock mock-dialog" aria-hidden="true"><p>Установить расширение «Reshka»?</p>'
            '<span class="mock-btns"><i>Отмена</i><b>Установить расширение</b></span></figure>')


def mock_popup():
    return ('<figure class="mock mock-popup" aria-hidden="true"><p class="mp-title">Reshka</p><label>Пароль</label>'
            '<span class="mp-field">••••••••••••</span><span class="mp-check"><i></i>Запомнить на этом компьютере</span>'
            '<b class="mp-btn">Открыть</b></figure>')


def mock_toolbar(yandex):
    menu = ('<span class="mt-menu"><span>Дополнения</span></span>' if yandex else
            '<span class="mt-menu"><span class="mt-item">Reshka</span></span>')
    icon = ('<span class="mt-burger">≡</span>' if yandex else
            '<svg class="mt-puzzle" viewBox="0 0 24 24"><path d="M10 3a2 2 0 0 1 4 0v1h4a1 1 0 0 1 1 1v4h1a2 2 0 0 1 0 4h-1v5a1 1 0 0 1-1 1h-4v-1a2 2 0 0 0-4 0v1H6a1 1 0 0 1-1-1v-4H4a2 2 0 0 1 0-4h1V5a1 1 0 0 1 1-1h4z" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>')
    return f'<figure class="mock mock-toolbar" aria-hidden="true"><span class="mt-url">onlinetestpad.com</span>{icon}{menu}</figure>'


def install_steps(yandex):
    store_p = ('Яндекс Браузер ставит расширения оттуда же.' if yandex else
               'Откроется страница расширения в официальном магазине Google.')
    find = 'Найдите значок' if yandex else 'Откройте расширение'
    find_p = ('Он появится справа от адресной строки. Все расширения — в меню ≡ → «Дополнения».' if yandex else
              'Нажмите на пазл справа от адресной строки и выберите Reshka.')
    return f'''
      <li><span class="inst-n pix" aria-hidden="true">1</span><div class="inst-body"><h2>Откройте Reshka в Chrome Web Store</h2><p>{store_p}</p><a class="btn btn-go" href="#" data-store-link><span>Открыть Chrome Web Store</span></a></div></li>
      <li><span class="inst-n pix" aria-hidden="true">2</span><div class="inst-body"><h2>Нажмите «Установить»</h2><p>И подтвердите в окошке: «Установить расширение».</p></div>{mock_dialog()}</li>
      <li><span class="inst-n pix" aria-hidden="true">3</span><div class="inst-body"><h2>{find}</h2><p>{find_p}</p></div>{mock_toolbar(yandex)}</li>
      <li><span class="inst-n pix" aria-hidden="true">4</span><div class="inst-body"><h2>Введите пароль</h2><p>Он приходит после оплаты подписки. Нажмите «Открыть» — это нужно один раз на компьютере.</p></div>{mock_popup()}</li>
      <li><span class="inst-n pix" aria-hidden="true">5</span><div class="inst-body"><h2>Откройте тест и нажмите {combo(9)}</h2><p>Панель Reshka появится рядом с вопросом. На Mac вместо Ctrl — Control.</p></div></li>'''


page('install/', 'Установка — Reshka',
     'Как установить Reshka в Chrome и Яндекс Браузер: пять шагов, около минуты.',
     cta=('Ещё нет пароля?', 'Он приходит сразу после оплаты подписки.', ('Выбрать тариф', 'pricing/'), None),
     body=f'''
  <section class="page-head wrap">
    <h1 class="page-title">Установка</h1>
    <p class="page-sub">Установка версии для OnlineTestPad в Chrome или Яндекс Браузере на компьютере занимает около минуты.</p>
    <a class="text-link" href="{{p}}how/#web-shortcuts">Клавиши версии для обычных веб-страниц <span aria-hidden="true">→</span></a>
    {send_note('Reshka ставится в браузер на компьютере. Отправьте себе ссылку и откройте её там.')}
  </section>

  <section class="install wrap" aria-label="Шаги установки">
    <div class="seg seg-browser" role="tablist" aria-label="Браузер">
      <button type="button" role="tab" id="tab-chrome" aria-controls="inst-chrome" aria-selected="true">Google Chrome</button>
      <button type="button" role="tab" id="tab-yandex" aria-controls="inst-yandex" aria-selected="false">Яндекс Браузер</button>
    </div>
    <ol class="inst-steps" id="inst-chrome" role="tabpanel" aria-labelledby="tab-chrome">{install_steps(False)}
    </ol>
    <ol class="inst-steps" id="inst-yandex" role="tabpanel" aria-labelledby="tab-yandex" hidden>{install_steps(True)}
    </ol>
  </section>''')

# ───────────── pricing ─────────────
page('pricing/', 'Тарифы — Reshka',
     'Соло — 390 ₽ в месяц, одна модель на вопрос. Дуэт — 690 ₽ в месяц, две модели решают одновременно и сверяют ответ.',
     body=f'''
  <section class="page-head wrap">
    <h1 class="page-title">Тарифы</h1>
    <p class="page-sub">Платите за месяц или сразу за семестр — так примерно на четверть дешевле.</p>
    <div class="seg seg-period" role="group" aria-label="Период оплаты">
      <button type="button" aria-pressed="true" data-period="month">Месяц</button>
      <button type="button" aria-pressed="false" data-period="term">Семестр — 4 месяца</button>
    </div>
  </section>

  <section class="wrap plans" id="plans" aria-label="Тарифы">
    <article class="plan">
      <h2>Соло</h2>
      <p class="plan-sub">Одна модель на каждый вопрос.</p>
      <p class="price"><span class="amount" data-month="390 ₽" data-term="1 190 ₽">390 ₽</span><span class="per" data-month="в месяц" data-term="за 4 месяца, 298 ₽ в месяц">в месяц</span></p>
      <ul>
        <li>Ответ и решение в 1–3 строки</li>
        <li>Заполнение всех типов полей</li>
        <li>Горячие клавиши и скрытая панель</li>
      </ul>
      <a class="btn btn-ghost" href="#plans" data-plan="solo"><span>Выбрать Соло</span></a>
    </article>
    <article class="plan plan-duo">
      <h2>Дуэт <span class="tag">Рекомендуем</span></h2>
      <p class="plan-sub">Две модели решают одновременно и сверяют ответ.</p>
      <p class="price"><span class="amount" data-month="690 ₽" data-term="1 990 ₽">690 ₽</span><span class="per" data-month="в месяц" data-term="за 4 месяца, 498 ₽ в месяц">в месяц</span></p>
      <ul>
        <li>Всё, что в Соло</li>
        <li>Вторая модель на каждом вопросе</li>
        <li>Сверка в панели: ✓ или ✗</li>
      </ul>
      <a class="btn btn-go" href="#plans" data-plan="duo"><span>Выбрать Дуэт</span></a>
    </article>
  </section>

  <section class="section after" aria-labelledby="after-title">
    <div class="wrap">
      <h2 id="after-title" class="sec-title">После оплаты</h2>
      <ol class="steps">
        <li><span class="step-n pix" aria-hidden="true">1</span><h3>Получите пароль</h3><p>Он открывает ваш ключ. На одном компьютере его вводят один раз.</p></li>
        <li><span class="step-n pix" aria-hidden="true">2</span><h3>Установите расширение</h3><p>Из Chrome Web Store, около минуты. <a href="{{p}}install/">Инструкция</a></p></li>
        <li><span class="step-n pix" aria-hidden="true">3</span><h3>Откройте тест</h3><p>И нажмите Ctrl + Shift + 9 на первом вопросе.</p></li>
      </ol>
    </div>
  </section>''')

# ───────────── faq ─────────────
QA = [
    ('Где работает Reshka?', 'Для onlinetestpad.com есть отдельное расширение. На других сайтах версия Reshka для веб-страниц читает вопросы с экрана или из выбранной области. <a href="{p}how/#web-shortcuts">Клавиши для Windows и Mac</a>.'),
    ('А на телефоне?', 'Нет. Расширения ставятся в браузер на компьютере.'),
    ('Как установить?', 'Через Chrome Web Store, это около минуты. <a href="{p}install/">Пошаговая инструкция для Chrome и Яндекс Браузера</a>.'),
    ('Reshka сама переходит к следующему вопросу?', 'Нет. Она отмечает ответ и останавливается. «Далее» и «Завершить» нажимаете вы.'),
    ('Насколько точные ответы?', 'Рядом с ответом всегда есть решение в одну–три строки — видно, откуда взялся ответ. В тарифе Дуэт вопрос решают две модели, и если ответы разошлись, в панели появится ✗.'),
    ('Что с формулами и картинками?', 'Рисунки из вопроса отправляются вместе с текстом. Если какой-то не прочитался, панель скажет, сколько именно.'),
    ('Нужен ли VPN?', 'Нет. Reshka сама выбирает сервер, который доступен из вашей сети.'),
    ('Панель OnlineTestPad видно на странице?', 'Она маленькая, стоит на рекламном блоке и не раскрывается сама — ответ виден только после клика на глаз. Ctrl + Shift + 8 прячет её совсем.'),
    ('Можно на нескольких компьютерах?', 'Да, пароль работает на любом. На чужом компьютере снимите галочку «Запомнить» — ключ сотрётся, когда браузер закроется.'),
]
items = '\n'.join(f'      <details>\n        <summary>{q}</summary>\n        <p>{a}</p>\n      </details>' for q, a in QA)
page('faq/', 'Вопросы — Reshka',
     'Где работает Reshka, нужен ли VPN, можно ли на нескольких компьютерах и что с формулами на картинках.',
     cta=('Проще один раз попробовать', 'Тренировочный тест прямо на сайте: «?», глаз, «Далее». Без установки.', 'try', None),
     body=f'''
  <section class="page-head wrap">
    <h1 class="page-title">Вопросы и ответы</h1>
  </section>
  <section class="wrap faq" aria-label="Ответы">
    <div class="faq-list">
{items}
    </div>
  </section>''')
