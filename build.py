"""Build the static landing from the copy checked against the current Figma frame."""
import html
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
copy = {row['id']: row['text'] for row in json.loads((ROOT / 'content-reference.json').read_text())}

def revision(path):
    return hashlib.sha256((ROOT / path).read_bytes()).hexdigest()[:12]

# Keep short Russian words with the word that follows, including across
# manual line breaks in the design. Hidden desktop breaks need a space too.
SHORT_WORD = re.compile(
    r'(?<![\w-])(в|во|к|ко|с|со|у|о|об|обо|от|ото|до|за|из|из-за|из-под|на|'
    r'над|под|по|при|про|для|без|перед|через|после|а|и|или|но|не|ни|да|я)[ \n](?=\S)',
    re.IGNORECASE,
)

def format_copy(value):
    value = SHORT_WORD.sub(r'\1' + '\u00a0', value).replace(' —', '\u00a0—')
    return html.escape(value).replace('\n', '<br class="desktop-br">\n')

def text(node):
    return format_copy(copy[node])

CREATE_DIARY = 'Создать дневник'

def button(label=CREATE_DIARY, style='', extra=''):
    signup = 'data-signup="create-diary"' if label == CREATE_DIARY else 'data-signup'
    return f'<button class="button {style}" type="button" {signup} {extra}><span>{format_copy(label)}</span></button>'

situations = ''.join(f'''<article class="situation-card">
  <span class="eyebrow situation-number">0{i + 1}</span>
  <div class="situation-copy"><h3>{text(title)}</h3><p>{text(body)}</p></div>
</article>''' for i, (title, body) in enumerate([('557:839','557:840'),('557:843','557:844'),('557:847','557:848')]))

steps = [
    ('Добавляйте важное', 'Опишите ситуацию, реакцию питомца и своё действие.\nПрикрепите фото или видео — так будет проще\nвспомнить детали, когда они понадобятся.', 'step-02-observations-v1.png', 'Девушка снимает на телефон, как котёнок играет с игрушкой'),
    ('Упорядочьте сведения', 'Помощник свяжет новые записи с историей питомца\nи выделит, что изменилось. Важные сведения\nдля памятки подтверждаете вы.', 'step-03-organize-v1.png', 'Девушка просматривает упорядоченные наблюдения на планшете рядом с котёнком'),
    ('Используйте историю', 'Вернитесь к похожим эпизодам, соберите историю\nдля специалиста или передайте близкому памятку\nс привычками и актуальными инструкциями.', 'step-04-share-care-v1.png', 'Девушка передаёт близкому памятку по уходу за котёнком'),
]
step_html = ''.join(f'''<details class="step-row"><summary><span class="step-number">0{i+2}</span><span>{format_copy(title)}</span><span class="expand-icon" aria-hidden="true"></span></summary><div class="step-answer"><p>{format_copy(body)}</p><img class="observation-illustration" src="./assets/{image}" alt="{html.escape(alt)}" width="1672" height="941" loading="lazy" decoding="async"></div></details>''' for i,(title,body,image,alt) in enumerate(steps))

evidence = ''.join(f'''<article class="evidence-card {'evidence-ai' if i == 2 else ''}">
 <p class="eyebrow">{text(label)}</p><h3>{text(title)}</h3><p class="evidence-body">{text(body)}</p>
</article>''' for i, (label,title,body) in enumerate([('557:874','557:875','557:876'),('557:878','557:879','557:880'),('557:882','557:883','557:884')]))

principles = ''.join(f'''<article class="principle-row"><div class="principle-marker"><span>0{i+1}</span><span class="principle-dot {'pink-dot' if i%2 else ''}" aria-hidden="true"></span></div><div><h3>{text(title)}</h3><p>{text(body)}</p></div></article>''' for i,(title,body) in enumerate([('557:900','557:901'),('557:905','557:906'),('557:910','557:911'),('557:915','557:916')]))

benefits = ''.join(f'''<article class="benefit-card"><span class="benefit-number">{i+1}</span><h3>{text(title)}</h3><p>{text(body)}</p></article>''' for i,(title,body) in enumerate([('557:942','557:943'),('557:947','557:948'),('557:952','557:953'),('557:957','557:958')]))

faq = [
    ('Нужно записывать каждый день?', 'Нет. Сохраняйте важные эпизоды, делайте паузы и продолжайте позже.'),
    ('Как подготовиться к консультации?', 'Соберите даты, наблюдения, фото и вопросы. Перед отправкой проверьте, что история верно отражает происходившее.'),
    ('Что AI учитывает при разборе?', 'Сведения из профиля и сохранённые наблюдения. В ответе показаны основания разбора.'),
    ('Что попадёт в памятку для близкого?', 'Привычки, распорядок и подтверждённые вами инструкции по уходу. Проверьте их актуальность, прежде чем делиться памяткой.'),
    ('Что делать, если появились симптомы?', 'Сохраните наблюдения для обсуждения со специалистом. Диагностика и лечение в возможности сервиса не входят.'),
    ('Можно пользоваться без AI?', 'Да. Сохраняйте записи и возвращайтесь к истории самостоятельно.'),
    ('Как прекратить пользоваться сервисом?', 'Приостановите записи или удалите профиль. Перед удалением можно выгрузить историю.'),
]
faq_html = ''.join(f'''<details class="faq-item" {'open' if i == 0 else ''}><summary><span>{format_copy(q)}</span><span class="expand-icon" aria-hidden="true"></span></summary><div class="faq-answer"><p>{format_copy(a)}</p></div></details>''' for i,(q,a) in enumerate(faq))

page = f'''<!doctype html>
<html lang="ru">
<head>
 <meta charset="utf-8">
 <meta name="viewport" content="width=device-width, initial-scale=1">
 <meta name="theme-color" content="#f7f4eb">
 <title>Без слов — всё важное о питомце в нужный момент</title>
 <meta name="description" content="Привычки, наблюдения и рекомендации о вашем питомце в одной истории. Вспоминайте прошлый опыт, готовьтесь к консультации и передавайте заботу близким.">
 <meta property="og:type" content="website">
 <meta property="og:locale" content="ru_RU">
 <meta property="og:title" content="Без слов — всё важное о питомце в нужный момент">
 <meta property="og:description" content="Вспомнить важное. Подготовиться к консультации. Передать заботу.">
 <link rel="icon" href="./assets/favicon.svg" type="image/svg+xml">
 <link rel="preload" href="./assets/fonts/DaysOne-Regular.ttf" as="font" type="font/ttf" crossorigin>
 <link rel="preload" href="./assets/fonts/Helvetica-Regular.otf" as="font" type="font/otf" crossorigin>
 <link rel="stylesheet" href="./styles.css?v={revision('styles.css')}">
 <link rel="stylesheet" href="./motion.css?v={revision('motion.css')}">
 <script src="./config.js?v={revision('config.js')}" defer></script>
 <script src="./script.js?v={revision('script.js')}" defer></script>
</head>
<body>
 <a class="skip-link" href="#main">К&nbsp;содержанию</a>
 <header class="site-header container">
   <a class="brand" href="#top" aria-label="Без слов — в начало">БЕЗ&nbsp;СЛОВ</a>
   <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="main-nav" aria-label="Открыть меню"><span></span><span></span></button>
   <nav class="main-nav" id="main-nav" aria-label="Основная навигация">
    <a href="#how">Как работает</a><a href="#example">Пример разбора</a><a href="#faq">Вопросы</a>{button(style='button-small')}
   </nav>
 </header>
 <main id="main">
  <div class="intro-shell">
   <section class="hero container" id="top" aria-labelledby="hero-title">
    <div class="hero-decoration" aria-hidden="true"></div>
    <div class="hero-kitten hero-kitten-hanging" aria-hidden="true"><img src="./assets/kitten-hanging-body-v1.png" alt="" width="1536" height="1024" fetchpriority="high"></div>
    <div class="hero-content"><h1 id="hero-title">{text('557:833')}</h1><p>{text('557:830')}</p>{button(style='button-light')}</div>
    <div class="hero-kitten hero-kitten-peeking" aria-hidden="true"><img src="./assets/kitten-peeking-v2.png" alt="" width="1536" height="1024" fetchpriority="high"></div>
   </section>
   <section class="situations container" aria-labelledby="situations-title">
    <div class="section-heading"><h2 id="situations-title">{text('557:835')}</h2><p>{text('557:836')}</p></div>
    <div class="situations-grid">{situations}<article class="start-card"><h3>{text('557:850')}</h3><p>{text('557:851')}</p>{button()}</article></div>
   </section>
  </div>
  <div class="journey-shell white-capsule">
   <section class="how container" id="how" aria-labelledby="how-title">
    <h2 class="section-title" id="how-title">{text('557:855')}</h2>
    <div class="steps">
     <details class="step-row step-first" open><summary><span class="step-number">01</span><span>{text('557:858')}</span><span class="expand-icon" aria-hidden="true"></span></summary><div class="step-answer"><p>{text('557:862')}</p><img class="observation-illustration" src="./assets/add-context-observation-v1.png" alt="Девушка записывает наблюдения о котёнке в дневник" width="1672" height="941" loading="lazy" decoding="async"></div></details>
     {step_html}
    </div>
    <div class="section-action">{button('Сделать первую запись')}</div>
   </section>
   <section class="example container" id="example" aria-labelledby="example-title"><div class="section-heading"><h2 id="example-title">{text('557:871')}</h2><p>{text('557:872')}</p></div><div class="evidence-grid">{evidence}</div></section>
  </div>
  <section class="story-section" aria-labelledby="story-title"><div class="container"><div class="section-heading"><h2 id="story-title">{text('557:889')}</h2><p>{text('557:890')}</p></div><div class="section-action">{button('Начать свою историю')}</div><img class="story-illustration" src="./assets/hero-companions-v5.png" alt="Девушка с дневником рядом с собакой и кошкой" width="1536" height="1024" loading="lazy" decoding="async"></div></section>
  <div class="details-shell white-capsule">
   <section class="principles container" aria-labelledby="principles-title"><div class="section-heading"><h2 id="principles-title">{text('557:895')}</h2><p>{text('557:896')}</p></div><div class="principles-list">{principles}</div></section>
   <section class="attention-callout container" aria-labelledby="attention-title"><div class="callout-decoration" aria-hidden="true"></div><h2 id="attention-title">{text('557:932')}</h2><p>{text('557:933')}</p>{button(style='button-light')}</section>
   <section class="benefits container" aria-labelledby="benefits-title"><div class="section-heading"><h2 id="benefits-title">{text('557:937')}</h2><p>{text('557:938')}</p></div><div class="benefits-grid">{benefits}</div>
    <h3 class="examples-heading">{text('557:959')}</h3>
    <div class="product-previews">
     <figure class="product-preview"><div class="preview-frame preview-care"><div class="mock-toolbar"><span class="mock-brand">БЕЗ&nbsp;СЛОВ</span><span>Белла</span></div><div class="mock-note"><h4>{text('557:965')}</h4><p>{text('557:966')}</p>
      <button type="button" class="mock-button" data-bella="care" aria-haspopup="dialog" aria-controls="bella-dialog">{text('557:968')}</button>
     </div></div><figcaption><h4>{text('557:980')}</h4><p>{text('557:982')}</p></figcaption></figure>
     <figure class="product-preview"><div class="preview-frame preview-history"><h4>История Беллы</h4>
      <ol class="mock-timeline">
       <li><button type="button" data-bella="first" aria-haspopup="dialog" aria-controls="bella-dialog"><span>Первая запись</span><strong>Ушла из&nbsp;комнаты</strong></button></li>
       <li><button type="button" data-bella="next" aria-haspopup="dialog" aria-controls="bella-dialog"><span>Следующая запись</span><strong>Осталась на&nbsp;расстоянии</strong></button></li>
      </ol>
     </div><figcaption><h4>{text('557:981')}</h4><p>{text('557:983')}</p></figcaption></figure>
    </div><div class="section-action">{button()}</div>
   </section>
   <section class="faq container" id="faq" aria-labelledby="faq-title"><h2 class="section-title" id="faq-title">{text('557:986')}</h2><div class="faq-list">{faq_html}</div><div class="section-action">{button()}</div></section>
   <section class="final-cta" aria-labelledby="final-title"><div class="container final-cta-content"><h2 id="final-title">{text('557:1004')}</h2><p>{text('557:1005')}</p>{button()}</div></section>
  </div>
 </main>
 <footer class="site-footer"><div class="container">
  <div class="footer-main">
   <div><a class="brand footer-brand" href="#top">БЕЗ&nbsp;СЛОВ</a><p class="footer-tagline">{text('557:1009')}</p></div>
   <nav class="footer-nav" aria-label="Социальные сети проекта"><a href="https://dzen.ru/id/6ad60bcfd802a47910292e13" target="_blank" rel="noopener noreferrer">Дзен</a><a href="https://t.me/hvostolap" target="_blank" rel="noopener noreferrer">Телеграм</a><a href="https://vk.ru/club244319343" target="_blank" rel="noopener noreferrer">Вконтакте</a></nav>
  </div>
  <div class="footer-bottom"><span>©&nbsp;2026 Без&nbsp;слов</span><button type="button" data-signup>Войти в&nbsp;дневник</button></div>
  <nav class="footer-privacy" aria-label="Конфиденциальность">
   <a href="./privacy.html">Политика конфиденциальности</a>
   <button type="button" data-cookie-settings aria-controls="analytics-notice" aria-expanded="false" hidden>Настройки cookie</button>
  </nav>
 </div></footer>
 <dialog class="signup-dialog" id="signup-dialog" aria-labelledby="signup-title" aria-describedby="signup-description">
  <button class="dialog-close" type="button" data-close-dialog aria-label="Закрыть"><span aria-hidden="true"></span></button>
  <div class="signup-form-view" id="signup-form-view"><p class="dialog-kicker">БЕЗ&nbsp;СЛОВ</p><h2 id="signup-title">Встретимся<br>в&nbsp;дневнике</h2><p id="signup-description">Хотите попробовать «Без&nbsp;слов» в&nbsp;числе первых? Укажите свою электронную почту.</p>
   <form id="signup-form" class="ym-disable-keys" method="dialog" novalidate>
    <label for="signup-email">Ваша почта</label>
    <input id="signup-email" class="ym-disable-keys" name="email" type="email" autocomplete="email" inputmode="email" placeholder="name@example.ru" maxlength="254" required aria-describedby="signup-error signup-note">
    <div class="signup-honeypot" aria-hidden="true"><label for="signup-website">Ваш сайт</label><input id="signup-website" name="website" type="text" tabindex="-1" autocomplete="off"></div>
    <p class="form-error" id="signup-error" role="alert"></p>
    <div class="signup-consent">
     <input id="signup-consent" type="checkbox" name="consent" required autocomplete="off" aria-describedby="consent-error">
     <label for="signup-consent">Я&nbsp;ознакомлен(а) с&nbsp;<a href="./privacy.html" target="_blank" rel="noopener noreferrer">политикой конфиденциальности</a> и&nbsp;даю согласие на&nbsp;обработку персональных данных.</label>
    </div>
    <p class="form-error" id="consent-error" role="alert"></p>
    <button class="button signup-submit" type="submit"><span>Записаться на&nbsp;тестирование</span><span class="button-spinner" aria-hidden="true"></span></button>
    <p class="signup-note" id="signup-note"><span>Используем почту только для&nbsp;связи о&nbsp;тестировании.</span> <button type="button" data-info="privacy">Как обрабатываем данные</button></p>
   </form>
  </div>
  <div class="signup-success-view" id="signup-success-view" hidden><p class="dialog-kicker">БЕЗ&nbsp;СЛОВ</p><h2 id="signup-success-title">Спасибо за&nbsp;интерес!</h2><p id="signup-success-description" role="status">Скоро свяжемся с&nbsp;вами по&nbsp;почте и&nbsp;расскажем, как попробовать дневник «Без&nbsp;слов».</p><button class="button" type="button" data-close-dialog>Понятно</button></div>
 </dialog>
 <dialog class="info-dialog bella-dialog" id="bella-dialog" aria-labelledby="bella-care-title">
  <button class="dialog-close" type="button" aria-label="Закрыть"><span aria-hidden="true"></span></button>
  <article id="bella-care" hidden>
   <p class="bella-label">Пример памятки для&nbsp;близких</p>
   <h2 id="bella-care-title" tabindex="-1">В&nbsp;гостях у&nbsp;Беллы</h2>
   <h3>Когда придете</h3>
   <p>Белла часто прячется под&nbsp;креслом. Оставьте дверь в&nbsp;спальню открытой, чтобы она могла уйти в&nbsp;тихое место.</p>
   <h3>Как познакомиться</h3>
   <p>Сядьте на&nbsp;диван и&nbsp;дайте ей время. Не&nbsp;подходите к&nbsp;креслу и&nbsp;не&nbsp;берите Беллу на&nbsp;руки. Если захочет, она сама подойдет.</p>
   <h3>Перед&nbsp;уходом</h3>
   <p>Проверьте, есть&nbsp;ли вода в&nbsp;миске на&nbsp;кухне. Напишите мне, выходила&nbsp;ли Белла из&nbsp;укрытия.</p>
   <button type="button" class="button" data-bella="first">Посмотреть историю Беллы</button>
  </article>
  <article id="bella-first" hidden>
   <p class="bella-label">История Беллы · 12&nbsp;мая</p>
   <h2 id="bella-first-title" tabindex="-1">Ушла из&nbsp;комнаты</h2>
   <h3>Что случилось</h3>
   <p>Вечером к&nbsp;нам пришел друг. Белла спала на&nbsp;подоконнике, а&nbsp;когда услышала его голос, спрыгнула и&nbsp;спряталась под&nbsp;креслом.</p>
   <h3>Что мы сделали</h3>
   <p>Я&nbsp;показала другу, где она прячется. Он подошел к&nbsp;креслу и&nbsp;протянул руку.</p>
   <h3>Как отреагировала Белла</h3>
   <p>Она сразу ушла в&nbsp;спальню. Вернулась на&nbsp;подоконник, только когда друг ушел.</p>
   <button type="button" class="button" data-bella="next">Следующая запись</button>
  </article>
  <article id="bella-next" hidden>
   <p class="bella-label">История Беллы · 19&nbsp;мая</p>
   <h2 id="bella-next-title" tabindex="-1">Осталась на&nbsp;расстоянии</h2>
   <h3>Что случилось</h3>
   <p>Через&nbsp;неделю тот&nbsp;же друг снова зашел на&nbsp;чай. Белла выглянула из-за&nbsp;кресла.</p>
   <h3>Что мы сделали</h3>
   <p>В&nbsp;этот раз я&nbsp;попросила его не&nbsp;подходить к&nbsp;Белле. Мы сели на&nbsp;диван и&nbsp;продолжили разговаривать.</p>
   <h3>Как отреагировала Белла</h3>
   <p>Минут через&nbsp;десять она вышла и&nbsp;легла на&nbsp;подоконник. К&nbsp;нам не&nbsp;подошла, но&nbsp;весь вечер провела в&nbsp;комнате.</p>
   <button type="button" class="button" data-bella="first">Первая запись</button>
  </article>
 </dialog>
 <dialog class="info-dialog" id="info-dialog" aria-labelledby="info-title"><button class="dialog-close" type="button" data-close-info aria-label="Закрыть"><span aria-hidden="true"></span></button><h2 id="info-title"></h2><div id="info-content"></div></dialog>
 <aside class="analytics-notice" id="analytics-notice" aria-label="Настройки cookie" hidden>
  <p>С&nbsp;вашего согласия мы используем cookie Яндекс&nbsp;Метрики, чтобы понять, как пользуются сайтом. <a href="./privacy.html#cookies" target="_blank" rel="noopener noreferrer">Подробнее о&nbsp;cookie</a></p>
  <div class="cookie-actions">
   <button class="button button-light" type="button" data-analytics-choice="no">Отклонить</button>
   <button class="button" type="button" data-analytics-choice="yes">Принять</button>
  </div>
 </aside>
 <noscript><p class="noscript-note">Чтобы открыть форму записи на&nbsp;тестирование, включите JavaScript. Текст страницы и&nbsp;ответы на&nbsp;вопросы доступны без&nbsp;него.</p></noscript>
</body>
</html>'''

policy = f'''<!doctype html>
<html lang="ru">
<head>
 <meta charset="utf-8">
 <meta name="viewport" content="width=device-width, initial-scale=1">
 <meta name="theme-color" content="#f7f4eb">
 <title>Политика конфиденциальности — Без слов</title>
 <meta name="description" content="Как демоформа проверяет почту, как используются cookie и как изменить настройки Яндекс Метрики на сайте «Без слов».">
 <link rel="icon" href="./assets/favicon.svg" type="image/svg+xml">
 <link rel="stylesheet" href="./styles.css?v={revision('styles.css')}">
</head>
<body class="policy-page">
 <header class="policy-header container">
  <a class="brand" href="./index.html">БЕЗ&nbsp;СЛОВ</a>
  <a class="policy-back" href="./index.html">На&nbsp;главную</a>
 </header>
 <main class="container">
  <div class="policy-hero">
   <h1>Политика<br>конфиденциальности</h1>
   <p>Редакция от&nbsp;<time datetime="2026-12-24">24&nbsp;декабря 2026&nbsp;года</time></p>
   <img src="./assets/kitten-peeking-v2.png" alt="">
  </div>
  <div class="policy-content">
   <section>
    <h2>О&nbsp;сайте</h2>
    <p>«Без слов» — учебный проект о&nbsp;дневнике для&nbsp;владельцев питомцев. Здесь можно посмотреть пример дневника и&nbsp;попробовать демоформу. Сайт доступен без&nbsp;регистрации, ввода почты и&nbsp;согласия на&nbsp;аналитику.</p>
   </section>
   <section id="form">
    <h2>Как мы обрабатываем почту</h2>
    <p>В&nbsp;демоформе вы даёте согласие на&nbsp;обработку адреса электронной почты для&nbsp;проверки его формата. Проверка проходит в&nbsp;вашем браузере. Можно использовать тестовый адрес, например name@example.org.</p>
    <p>Сайт не&nbsp;отправляет адрес на&nbsp;сервер или в&nbsp;Яндекс Метрику, не&nbsp;сохраняет его в&nbsp;базе и&nbsp;не&nbsp;отправляет приглашений. Когда вы завершаете заполнение или закрываете форму, мы очищаем поле и&nbsp;снимаем отметку согласия.</p>
    <p>Вы можете передумать в&nbsp;любой момент до&nbsp;завершения — снимите галочку и&nbsp;закройте форму. Согласие в&nbsp;форме не&nbsp;включает аналитику.</p>
   </section>
   <section id="cookies">
    <h2>Cookie и&nbsp;Яндекс Метрика</h2>
    <p>Cookie — это небольшие файлы, которые браузер хранит на&nbsp;устройстве. На&nbsp;главной странице мы подключаем Яндекс Метрику только после нажатия «Принять». На&nbsp;странице политики счётчика нет.</p>
    <p>Если вы разрешите аналитику, Яндекс получит технические данные о&nbsp;посещении, включая IP-адрес, сведения о&nbsp;браузере, страницу и&nbsp;источник перехода. Мы смотрим, сколько посетителей открывают и&nbsp;заполняют форму. Запись сеансов через Вебвизор отключена.</p>
    <p>Метрика использует cookie и&nbsp;локальное хранилище для&nbsp;учёта визитов. Например, cookie _ym_uid помогает различать браузеры и&nbsp;хранится до&nbsp;года. Яндекс описывает <a href="https://yandex.ru/support/metrica/ru/general/how-it-works" rel="noreferrer">работу счётчика</a> и&nbsp;<a href="https://yandex.ru/support/metrica/ru/general/cookie-usage.html" rel="noreferrer">сроки хранения cookie</a>.</p>
   </section>
   <section>
    <h2>Как изменить выбор</h2>
    <p>Нажмите «Отклонить», чтобы пользоваться сайтом без&nbsp;Метрики. Если ничего не&nbsp;выбрать, аналитика тоже останется выключенной. Мы запоминаем ваш ответ в&nbsp;локальном хранилище браузера до&nbsp;изменения выбора или очистки данных сайта. Если хранилище недоступно, при&nbsp;следующем посещении спросим снова.</p>
    <p>Открыть <a href="./index.html#cookie-settings">настройки cookie</a> можно в&nbsp;подвале главной страницы. Если отозвать согласие, страница перезагрузится без&nbsp;счётчика. Чтобы удалить уже сохранённые cookie и&nbsp;локальные данные, очистите данные сайта в&nbsp;настройках браузера.</p>
   </section>
   <section>
    <h2>Хостинг и&nbsp;внешние ссылки</h2>
    <p>Сайт размещён на&nbsp;GitHub Pages. Для&nbsp;безопасности хостинг регистрирует IP-адрес посетителя при&nbsp;загрузке страниц. Это происходит независимо от&nbsp;выбора cookie. Подробнее — в&nbsp;<a href="https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection" rel="noreferrer">документации GitHub Pages</a>.</p>
    <p>При переходе по&nbsp;ссылкам на&nbsp;другие сайты и&nbsp;в&nbsp;социальные сети действуют правила соответствующих площадок.</p>
   </section>
   <section>
    <h2>Связь с&nbsp;проектом</h2>
    <p>Автор проекта — Виктория Мурадова. По&nbsp;вопросам об&nbsp;обработке данных можно обратиться через <a href="https://vk.ru/club244319343" rel="noreferrer">сообщество проекта ВКонтакте</a>. Не&nbsp;публикуйте личные данные в&nbsp;открытых комментариях.</p>
   </section>
  </div>
 </main>
 <footer class="container policy-end">
  <a href="./index.html" class="button">Вернуться на&nbsp;сайт</a>
  <a href="./index.html#cookie-settings" class="policy-back">Настройки cookie</a>
 </footer>
</body>
</html>'''

(ROOT / 'index.html').write_text(page)
(ROOT / 'privacy.html').write_text(policy)
print('Built index.html and privacy.html')
