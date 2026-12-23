// Brentwood Project — интерактив брендбука (index.html). Без зависимостей.
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;

  // на сайте .md открываются голым текстом — ведём на просмотр в GitHub; локально ссылки остаются на файлы
  if (location.protocol === 'https:') $$('a[href$=".md"]').forEach(a => { a.href = `https://github.com/bw-p/assets/blob/main/${a.getAttribute('href')}`; });

  // ---------- тема (localStorage — только удобство) ----------
  try { const t = localStorage.getItem('bw-theme'); if (t) root.dataset.theme = t; } catch { /* приватный режим */ }
  $('#themeBtn').addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    try { localStorage.setItem('bw-theme', root.dataset.theme); } catch { /* нет хранилища */ }
    syncHead();
  });

  // ---------- гамма: data-accent на <html> ----------
  const ACCENTS = { orange: '#F8A42A', green: '#7CCB4E', purple: '#B388F5' };
  function setAccent(name) {
    if (!ACCENTS[name]) return;
    root.dataset.accent = name;
    // фон лаунчера и первого слайда — из той же гаммы
    const bg = `url('backgrounds/${{ orange: 'ls-sunset', green: 'palms-road', purple: 'ls-night' }[name]}.jpg')`;
    [$('.launcher .bd'), $('.hero-slide')].forEach(el => { el.style.backgroundImage = bg; });
    $$('#accents button').forEach(b => b.setAttribute('aria-pressed', b.dataset.accent === name));
    try { localStorage.setItem('bw-accent', name); } catch { /* нет хранилища */ }
  }
  try { setAccent(localStorage.getItem('bw-accent')); } catch { /* приватный режим */ }
  $('#accents').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { setAccent(b.dataset.accent); syncHead(); } });

  // ---------- шапка: прозрачная на hero → стекло ----------
  const head = $('#head'), hero = $('#top'), headMark = $('#headMark');
  function syncHead() {
    const solid = scrollY > hero.offsetHeight - 120 || $('#mobileNav').classList.contains('is-open');
    head.classList.toggle('is-solid', solid);
    headMark.src = solid && root.dataset.theme === 'light' ? 'logo/bw-mark-small-ink.png' : 'logo/bw-mark-small-white.png';
    const sfx = (root.dataset.accent || 'orange') === 'orange' ? '' : `-${root.dataset.accent}`;
    $('#footLockup').src = `logo/bw-lockup-${root.dataset.theme === 'light' ? 'light' : 'dark'}-bg${sfx}.png`;
  }
  addEventListener('scroll', syncHead, { passive: true });
  syncHead();
  $('#menuBtn').addEventListener('click', e => {
    const open = $('#mobileNav').classList.toggle('is-open');
    e.currentTarget.setAttribute('aria-expanded', open);
    syncHead();
  });
  $$('#mobileNav a').forEach(a => a.addEventListener('click', () => { $('#mobileNav').classList.remove('is-open'); $('#menuBtn').setAttribute('aria-expanded', false); syncHead(); }));

  // ---------- hero: кроссфейд слайдов раз в 7 с ----------
  const slides = $$('.hero-slide'), dots = $('#heroDots');
  let cur = 0, timer;
  slides.forEach((_, i) => {
    const b = document.createElement('button');
    b.setAttribute('aria-label', `Слайд ${i + 1}`);
    b.addEventListener('click', () => show(i, true));
    dots.append(b);
  });
  function show(i, manual) {
    slides[cur].classList.remove('is-on');
    cur = (i + slides.length) % slides.length;
    slides[cur].classList.add('is-on');
    $$('button', dots).forEach((b, k) => b.setAttribute('aria-current', k === cur));
    if (manual) { clearInterval(timer); start(); }
  }
  const start = () => { if (!reduce) timer = setInterval(() => show(cur + 1), 7000); };
  show(0); start();

  // ---------- появление секций и активный пункт меню ----------
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { threshold: .15 });
  $$('.reveal').forEach((el, i) => { el.style.transitionDelay = `${(i % 6) * 60}ms`; io.observe(el); });
  const tabs = $$('.head-nav .bw-tab');
  const spy = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) tabs.forEach(t => t.classList.toggle('is-active', t.hash === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  $$('section[id]').forEach(s => spy.observe(s));

  // ---------- toast, модалка, копирование ----------
  const toastEl = $('#toast');
  function toast(msg, c = 'var(--bw-accent)') {
    toastEl.textContent = msg; toastEl.style.setProperty('--c', c);
    toastEl.classList.add('is-open'); clearTimeout(toastEl._t);
    toastEl._t = setTimeout(() => toastEl.classList.remove('is-open'), 4000);
  }
  async function copy(text, okMsg) {
    try { await navigator.clipboard.writeText(text); toast(okMsg, 'var(--bw-live)'); return true; }
    catch { toast('Не удалось скопировать — выдели вручную', 'var(--bw-danger)'); return false; }
  }
  document.addEventListener('click', async e => {
    const ip = e.target.closest('[data-copy]');
    if (ip && await copy(ip.dataset.copy, 'IP скопирован')) { ip.classList.add('is-copied'); setTimeout(() => ip.classList.remove('is-copied'), 1500); }
    const ce = e.target.closest('[data-copy-el]');
    if (ce) copy($('#' + ce.dataset.copyEl).textContent, 'Код скопирован');
    const t = e.target.closest('[data-toast]');
    if (t) toast(t.dataset.toast, t.dataset.c);
    const sw = e.target.closest('.sw, .sw-mini');
    if (sw) copy(sw.dataset.hex, `Скопировано ${sw.dataset.hex}`);
    const tg = e.target.closest('.bw-toggle');
    if (tg) tg.setAttribute('aria-checked', tg.getAttribute('aria-checked') !== 'true');
    const tab = e.target.closest('.bw-tabs button.bw-tab');
    if (tab) $$('.bw-tab', tab.parentElement).forEach(b => b.setAttribute('aria-selected', b === tab));
  });
  const modal = $('#modal');
  $('#modalBtn').addEventListener('click', () => { modal.classList.add('is-open'); $('[data-close]', modal).focus(); });
  modal.addEventListener('click', e => { if (e.target === modal || e.target.closest('[data-close]')) modal.classList.remove('is-open'); });
  addEventListener('keydown', e => { if (e.key === 'Escape') modal.classList.remove('is-open'); });

  // ---------- цвета с контрастом ----------
  const COLORS = {
    neutral: [['bg', '#161616', 'Фон'], ['panel', '#1E1E1E', 'Карточки, меню'], ['field', '#212121', 'Поля ввода'], ['raised', '#262626', 'Ховер карточки'], ['line', '#2C2C2C', 'Рамки 1px'], ['line-strong', '#3A3A3A', 'Рамка в ховере'], ['faint', '#737373', 'Плейсхолдеры'], ['muted', '#A3A3A3', 'Вторичный текст'], ['text-2', '#E8E8E8', 'Длинный текст'], ['text', '#FFFFFF', 'Основной текст']],
    status: [['live', '#5FD08A', 'Онлайн'], ['success', '#96C23A', 'Успех'], ['warning', '#E5B93A', 'Внимание'], ['danger', '#D32F36', 'Ошибка, «Остановить»'], ['info', '#52B0F7', 'Справка']],
  };
  const lum = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)
    .map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)
    .reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
  $$('[data-swatches]').forEach(box => {
    box.innerHTML = COLORS[box.dataset.swatches].map(([n, h, role]) => {
      const onBg = ratio(h, '#161616'), onWhite = ratio(h, '#FFFFFF');
      const fg = onBg >= onWhite ? '#161616' : '#FFFFFF';
      return `<button class="sw" data-hex="${h}"><div class="chip" style="background:${h};color:${fg}"><span>Aa</span><span>${ratio(h, fg).toFixed(1)}:1</span></div>
        <div class="meta"><b>${n}</b>${role}<br><code>${h}</code> · на фоне ${onBg.toFixed(1)}:1</div></button>`;
    }).join('');
  });

  // ---------- шкала шрифта ----------
  const SCALE = [['6xl', 60, 800, -.035, 'Brentwood Project'], ['5xl', 48, 800, -.035, 'Добро пожаловать'], ['4xl', 36, 800, -.035, 'Правила сервера'], ['3xl', 30, 700, -.03, 'Новости проекта'],
    ['2xl', 24, 700, -.025, 'Личный кабинет'], ['xl', 20, 700, -.02, 'Трупы и /death'], ['lg', 18, 500, 0, 'Полностью ролевой сервер с максимальной свободой действий.'],
    ['md', 16, 400, 0, 'Солнце садится над Вайнвудом, пальмы вытягивают тени через весь бульвар.'], ['base', 14, 600, 0, 'Начать игру · Скопировать IP'], ['sm', 13, 500, 0, '20 декабря, 21:23 · 248 игроков'], ['xs', 12, 700, .12, 'Надзаголовок секции']];
  const scaleBox = $('#typeScale');
  function renderScale(custom) {
    scaleBox.innerHTML = SCALE.map(([t, px, w, tr, s]) => `<div class="type-row"><div class="meta"><b>${t}</b>${px}px · ${w}</div>
      <div class="s" style="font:${w} ${px}px/1.2 var(--bw-font);letter-spacing:${tr}em;${t === 'xs' ? 'text-transform:uppercase;color:var(--bw-brand-ink)' : ''}">${escapeHtml(custom || s)}</div></div>`).join('');
  }
  const escapeHtml = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  renderScale();
  $('#typeInput').addEventListener('input', e => renderScale(e.target.value.trim()));

  // ---------- лаунчер: масштаб окна 1300×850 и «Играть» ----------
  const frame = $('#launcherFrame'), launcher = $('#launcher');
  new ResizeObserver(() => { launcher.style.transform = `scale(${frame.clientWidth / 1300})`; }).observe(frame);
  $('#playBtn').addEventListener('click', e => {
    const b = e.currentTarget, playing = b.classList.toggle('bw-btn--danger');
    b.classList.toggle('bw-btn--accent', !playing);
    b.innerHTML = playing ? '<svg class="i"><use href="#i-stop"/></svg>Остановить' : '<svg class="i"><use href="#i-play"/></svg>Играть';
    $('#gameState').textContent = playing ? 'GTA SA запущена' : 'GTA SA не запущена';
  });

  // ---------- HUD ----------
  const hudBox = $('#hudBox');
  $('#hudZoom').addEventListener('click', e => {
    const z = hudBox.classList.toggle('zoom');
    hudBox.style.backgroundSize = z ? '300%' : 'cover';
    hudBox.style.backgroundPosition = z ? '100% 0' : 'center';
    $$('.td', hudBox).forEach(td => { td.style.transformOrigin = '100% 0'; td.style.scale = z ? '3' : ''; td.style.translate = z ? '-2% 0' : ''; });
    $('#hudChat').hidden = $('#hudNotify').hidden = z;
    $('#hudDialog').hidden = true;
    e.currentTarget.textContent = z ? 'Обычный масштаб' : 'Увеличить плашку';
  });
  $('#hudDlg').addEventListener('click', e => {
    const d = $('#hudDialog'); d.hidden = !d.hidden;
    e.currentTarget.textContent = d.hidden ? 'Показать диалог' : 'Скрыть диалог';
  });

  // ---------- конструктор постов (canvas) — раскладка docs/posts.md, как tools/build.py ----------
  // focus — что держать в кадре при обрезке: широкий пост и квадратная иконка (docs/backgrounds.md)
  // accent — гамма кадра, dim и ibr — затемнение и яркость фото в иконке, br — яркость фото в посте, %
  const BGS = [
    { id: 'ls-sunset', name: 'Закат над Лос-Сантосом', use: 'По умолчанию: новости, hero, open.mp', accent: 'orange', focus: [.5, .45], icon: [.45, .5], dim: 8, ibr: 130, br: 145 },
    { id: 'vinewood', name: 'Знак Vinewood', use: 'Ивенты, конкурсы', accent: 'orange', focus: [.5, .45], icon: [.42, .5], dim: 18, ibr: 95, br: 100 },
    { id: 'glen-park', name: 'Глен-Парк', use: 'Лор, районы, конкурсы', accent: 'orange', focus: [.35, .45], icon: [.35, .5], dim: 8, ibr: 125, br: 130 },
    { id: 'palms-road', name: 'Дорога у залива', use: 'Набор во фракции, Android', accent: 'green', focus: [.5, .45], icon: [.53, .5], dim: 18, ibr: 95, br: 100 },
    { id: 'east-ls', name: 'Ист-Лос-Сантос из машины', use: 'Обновления: транспорт, дороги', accent: 'orange', focus: [0, .45], icon: [.05, .5], dim: 8, ibr: 130, br: 135 },
    { id: 'library', name: 'Библиотека', use: 'Техработы, правила, гайды', accent: 'orange', focus: [.5, .45], icon: [.03, .5], dim: 8, ibr: 130, br: 140 },
    { id: 'ls-night', name: 'Лос-Сантос ночью', use: 'Вечерние ивенты, ночные рейды', accent: 'purple', focus: [.5, .45], icon: [.45, .5], dim: 0, ibr: 150, br: 150 },
    { id: 'vinewood-night', name: 'Vinewood ночью', use: 'Ночные ивенты, конкурсы', accent: 'purple', focus: [.5, .45], icon: [.42, .5], dim: 12, ibr: 90, br: 80 },
    { id: 'glen-green', name: 'Глен-Парк днём', use: 'Районы, банды, экономика', accent: 'green', focus: [.35, .45], icon: [.35, .5], dim: 10, ibr: 120, br: 125 },
  ].map(b => ({ ...b, src: `backgrounds/${b.id}.jpg` }));
  const thumbs = (cur = 0) => BGS.map((b, i) => `<button type="button" style="background-image:url('${b.src}');background-position:${b.focus[0] * 100}% 50%" aria-pressed="${i === cur}" aria-label="${b.name}" title="${b.name}"></button>`).join('');
  $('#bgList').innerHTML = BGS.map(b => `<figure style="margin:0"><img src="${b.src}" alt="${b.name}" style="border-radius:10px;aspect-ratio:16/9;object-fit:cover;object-position:${b.focus[0] * 100}% 50%;width:100%"><figcaption class="demo-label" style="margin-top:6px">${b.name} · ${b.use}</figcaption></figure>`).join('');
  const TPL = {
    news: { tag: 'Новость', title: 'Мы переезжаем:\nтеперь мы Brentwood Project', accent: 'Brentwood', sub: 'Аккаунты, имущество и донат сохранятся', meta: '', items: '', bg: 0, fmt: 0 },
    update: { tag: 'Обновление 2.4', title: 'Трупы, медики\nи новая смерть', accent: 'смерть', sub: '', meta: '', items: 'Тело остаётся на месте после /death\nМедики могут реанимировать\nНовая команда /examine\nИсправлено 37 ошибок', bg: 4, fmt: 0 },
    event: { tag: 'Ивент', title: 'Ночь в Вайнвуде', accent: 'Вайнвуде', sub: 'Гонки по холмам и вечеринка у знака', meta: 'Суббота · 20:00; Вайнвуд; Призы $50 000', items: '', bg: 7, fmt: 0 },
    recruit: { tag: 'Набор', title: 'LSPD ищет\nновых офицеров', accent: 'LSPD', sub: 'Обучение с нуля, карьера до капитана', meta: 'От 2 уровня; Без варнов; Заявка на форуме', items: '', bg: 3, fmt: 1 },
    contest: { tag: 'Конкурс', title: 'Лучший скриншот\nнедели', accent: 'скриншот', sub: '', meta: 'Приз 500 BW-коинов; До 28 декабря', items: '', bg: 2, fmt: 2 },
    tech: { tag: 'Техработы', title: 'Сервер обновляется', accent: '', sub: 'Лаунчер скачает обновление сам', meta: '21 декабря; 04:00 – 06:00 МСК', items: '', bg: 5, fmt: 0 },
    art: { tag: '', title: '', accent: '', sub: '', meta: '', items: '', bg: 0, fmt: 0 },
  };
  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const st = { w: 1280, h: 720, img: null, tpl: 'news', grid: false, badge: 'mark', auto: 'orange', photo: 'orange', br: 145, light: 'light', tone: 'base' };
  const accent = () => $('#accIn').value || st.auto;
  // ---------- тонкая настройка поста (docs/posts.md → «Свет и тонкая настройка») ----------
  const TUNE = ['tnBr', 'tnCon', 'tnSat', 'tnSep', 'tnTint', 'tnBot', 'tnLeft', 'tnTop', 'tnSh', 'tnZoom', 'tnBlur', 'tnSize'];
  // boost — какая доля рекомендованной для кадра яркости применяется
  const LIGHT = { light: { boost: 1, tnBot: 45, tnLeft: 15, tnTop: 0 }, mid: { boost: .5, tnBot: 60, tnLeft: 28, tnTop: 10 }, dark: { boost: 0, tnBot: 72, tnLeft: 35, tnTop: 18 } };
  const TONES = { orange: { base: '#F8A42A', hover: '#FFB94F', soft: '#FFC873' }, green: { base: '#7CCB4E', hover: '#95DD68', soft: '#A9E384' }, purple: { base: '#B388F5', hover: '#C6A3FF', soft: '#D0B5FF' } };
  const TINTS = { orange: '#C8691A', green: '#5B9447', purple: '#6248B0' };  // цвет фото при перекраске
  const tn = id => +$('#' + id).value;
  const setTn = o => { Object.entries(o).forEach(([id, v]) => { $('#' + id).value = v; }); TUNE.forEach(id => { $(`#${id}V`).textContent = tn(id) + $('#' + id).dataset.unit; }); };
  function applyLight(name = st.light) {
    const { boost, ...dark } = LIGHT[name]; st.light = name;
    $$('button', $('#tnPreset')).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === name));
    setTn({ ...dark, tnBr: Math.round(100 + ((st.br || 115) - 100) * boost) });
  }
  // чужая для кадра гамма — фото перекрашивается в неё; родная — остаётся как есть
  const applyGamma = () => setTn({ tnTint: st.photo && st.photo !== accent() ? 85 : 0, tnSep: accent() === 'orange' && st.photo ? 22 : 0 });
  function resetTune() {
    setTn({ tnCon: 100, tnSat: 108, tnSh: 55, tnZoom: 100, tnBlur: st.tpl === 'tech' ? 14 : 0, tnSize: 100 });
    st.tone = 'base'; $$('button', $('#tnTone')).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === 'base'));
    applyLight('light'); applyGamma();
  }
  let mark, markInk;
  const fields = ['tagIn', 'titleIn', 'accentIn', 'subIn', 'metaIn', 'itemsIn'];
  $('#bgs').innerHTML = thumbs();
  async function pickBg(i) {
    const b = $$('button', $('#bgs'))[i];
    $$('button', $('#bgs')).forEach(x => x.setAttribute('aria-pressed', x === b));
    st.img = await load(BGS[i].src); st.focus = [...BGS[i].focus]; st.auto = st.photo = BGS[i].accent; st.br = BGS[i].br;
    applyLight(); applyGamma();
  }
  function pickFmt(i) {
    const b = $$('button', $('#fmt'))[i];
    $$('button', $('#fmt')).forEach(x => x.setAttribute('aria-pressed', x === b));
    st.w = +b.dataset.w; st.h = +b.dataset.h;
    $('#postWrap').classList.toggle('v', st.h > st.w);
  }
  async function applyTpl(name) {
    const t = TPL[name]; st.tpl = name;
    ['tagIn', 'titleIn', 'accentIn', 'subIn', 'metaIn', 'itemsIn'].forEach((id, k) => { $('#' + id).value = t[['tag', 'title', 'accent', 'sub', 'meta', 'items'][k]]; });
    $('#textFields').hidden = name === 'art';
    $('#itemsLabel').hidden = name !== 'update';
    pickFmt(t.fmt); await pickBg(t.bg); setTn({ tnBlur: name === 'tech' ? 14 : 0 }); drawPost();
  }
  $('#tplIn').addEventListener('change', e => applyTpl(e.target.value));
  $('#accIn').addEventListener('change', () => { applyGamma(); drawPost(); });
  $('#tnPreset').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { applyLight(b.dataset.v); drawPost(); } });
  $('#tnTone').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { st.tone = b.dataset.v; $$('button', $('#tnTone')).forEach(x => x.setAttribute('aria-pressed', x === b)); drawPost(); } });
  $('#tnReset').addEventListener('click', () => { resetTune(); drawPost(); });
  TUNE.forEach(id => $('#' + id).addEventListener('input', () => {
    if (['tnBr', 'tnBot', 'tnLeft', 'tnTop'].includes(id)) $$('button', $('#tnPreset')).forEach(b => b.setAttribute('aria-pressed', false));
    setTn({}); drawPost();
  }));
  $('#badgeIn').addEventListener('change', e => { st.badge = e.target.value; drawPost(); });
  $('#bgs').addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    await pickBg($$('button', $('#bgs')).indexOf(b)); drawPost();
  });
  $('#upload').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    st.img = await load(URL.createObjectURL(f)); st.focus = [.5, .45]; st.auto = 'orange'; st.photo = null; st.br = 115; applyLight(); applyGamma();
    $$('button', $('#bgs')).forEach(x => x.setAttribute('aria-pressed', false)); drawPost();
  });
  $('#fmt').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    pickFmt($$('button', $('#fmt')).indexOf(b)); drawPost();
  });
  fields.forEach(id => $('#' + id).addEventListener('input', drawPost));
  $('#gridBtn').addEventListener('click', e => {
    st.grid = !st.grid; e.currentTarget.setAttribute('aria-pressed', st.grid);
    e.currentTarget.textContent = st.grid ? 'Скрыть сетку' : 'Показать сетку'; drawPost();
  });

  // обработка фото: sepia(.22) saturate(1.08) + затемнение в #161616
  // при размытии берём кадр с запасом: иначе края холста темнеют и появляется виньетка
  function paintShot(ctx, img, W, H, blur = 0, [fx, fy] = [.5, .45], zoom = 1, { sep = 22, sat = 108, br = 100, con = 100, tint = 0, tintColor } = {}) {
    const p = blur * 3, s = Math.max((W + 2 * p) / img.width, (H + 2 * p) / img.height) * zoom, iw = img.width * s, ih = img.height * s;
    ctx.save();
    ctx.filter = `brightness(${br}%) contrast(${con}%) sepia(${sep}%) saturate(${sat}%)${blur ? ` blur(${blur}px)` : ''}`;
    ctx.drawImage(img, -p + (W + 2 * p - iw) * fx, -p + (H + 2 * p - ih) * fy, iw, ih);
    ctx.restore();
    if (tint) {  // меняем только цвет, свет и тени кадра остаются
      ctx.save(); ctx.globalCompositeOperation = 'color'; ctx.globalAlpha = tint / 100; ctx.fillStyle = tintColor; ctx.fillRect(0, 0, W, H); ctx.restore();
    }
  }
  // перетаскивание кадра; get() -> { img, zoom, focus, W, H }
  function dragFrame(cv, get, set) {
    let d = null;
    cv.addEventListener('pointerdown', e => { const g = get(); if (g) { cv.setPointerCapture(e.pointerId); d = { x: e.clientX, y: e.clientY, f: [...g.focus] }; } });
    cv.addEventListener('pointermove', e => {
      const g = d && get(); if (!g) return;
      const k = g.W / cv.clientWidth, s = Math.max(g.W / g.img.width, g.H / g.img.height) * g.zoom;
      const move = (f, px, side, box) => { const over = side * s - box; return over > box * .001 ? Math.min(1, Math.max(0, f - px * k / over)) : f; };
      set([move(d.f[0], e.clientX - d.x, g.img.width, g.W), move(d.f[1], e.clientY - d.y, g.img.height, g.H)]);
    });
    ['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, () => { d = null; }));
  }
  dragFrame($('#post'), () => st.img && { img: st.img, zoom: tn('tnZoom') / 100, focus: st.focus, W: st.w, H: st.h }, f => { st.focus = f; drawPost(); });
  // контраст текста с фоном под ним: берём светлые места кадра, а не среднее
  function readability(ctx, x, y, w, h, color) {
    let data; try { data = ctx.getImageData(x, y, w, h).data; } catch { return null; }
    const ls = []; for (let i = 0; i < data.length; i += 4 * 97) ls.push(lum('#' + [data[i], data[i + 1], data[i + 2]].map(v => v.toString(16).padStart(2, '0')).join('')));
    ls.sort((a, b) => a - b); const bg = ls[Math.floor(ls.length * .9)], fg = lum(color);
    return (Math.max(fg, bg) + .05) / (Math.min(fg, bg) + .05);
  }
  function shade(ctx, W, H, stops, horizontal) {
    const g = horizontal ? ctx.createLinearGradient(0, 0, W, 0) : ctx.createLinearGradient(0, 0, 0, H);
    stops.forEach(([t, a]) => g.addColorStop(t, `rgba(22,22,22,${a})`));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  const glass = (ctx, x, y, w, h, r, fill = 'rgba(0,0,0,.55)') => { ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); };
  const setFont = (ctx, w, px, track = 0) => { ctx.font = `${w} ${px}px Manrope`; ctx.letterSpacing = `${track}px`; };

  // слово без знаков по краям: внутри они важны (19:00, 2.4)
  const bare = w => w.replace(/^[.,;:!?«»"()]+|[.,;:!?«»"()]+$/g, '').toLowerCase();
  function drawPost() {
    if (!st.img || !mark) return;
    const cv = $('#post'), { w: W, h: H } = st; cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d'), tpl = st.tpl, col = TONES[accent()][st.tone], wide = W / H > 1.4;
    const u = Math.min(W, H * 16 / 9) / 1280 * (wide ? 1 : 1.2), m = 64 * u;

    paintShot(ctx, st.img, W, H, tn('tnBlur') * u, st.focus, tn('tnZoom') / 100,
      { sep: tn('tnSep'), sat: tn('tnSat'), br: tn('tnBr'), con: tn('tnCon'), tint: tn('tnTint'), tintColor: TINTS[accent()] });
    const bot = tn('tnBot') / 100, left = tn('tnLeft') / 100, top = tn('tnTop') / 100;
    if (tpl === 'tech') { ctx.fillStyle = `rgba(22,22,22,${Math.min(.9, bot + .22)})`; ctx.fillRect(0, 0, W, H); }
    else if (tpl === 'art') shade(ctx, W, H, [[0, top + .1], [.25, 0], [.8, 0], [1, bot * .5]]);
    else {
      shade(ctx, W, H, [[0, top], [.4, 0], [1, bot]]);
      if (wide) shade(ctx, W, H, [[0, left], [.55, 0], [1, 0]], true);
    }
    // тень держит текст на светлом фото вместо сильного затемнения
    const textShadow = on => { ctx.shadowColor = on ? `rgba(0,0,0,${tn('tnSh') / 100})` : 'transparent'; ctx.shadowBlur = on ? 14 * u : 0; ctx.shadowOffsetY = on ? 2 * u : 0; };
    // знак и домен — всегда на своих местах
    const badge = st.badge;
    let mh = 84 * u, mw = mark.width * mh / mark.height;
    if (badge === 'tile' && tpl !== 'art') {  // знак на тёмной подложке
      const ts = 92 * u; glass(ctx, m, m, ts, ts, 20 * u, 'rgba(22,22,22,.92)');
      const ih = ts * .6, iw = mark.width * ih / mark.height; ctx.drawImage(mark, m + (ts - iw) / 2, m + (ts - ih) / 2, iw, ih);
      mh = mw = ts;
    } else if (tpl === 'art' || (badge !== 'mark' && badge !== 'block')) {
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 18 * u; ctx.shadowOffsetY = 6 * u;
      ctx.drawImage(mark, m, m, mw, mh); ctx.restore();
    } else mh = mw = 0;
    setFont(ctx, 600, 20 * u); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
    textShadow(true); ctx.fillText('bw-p.net', W - m, H - m); textShadow(false); ctx.textAlign = 'left';
    let read = null;

    if (tpl !== 'art') {
      const items = tpl === 'update' ? $('#itemsIn').value.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 4) : [];
      const meta = $('#metaIn').value.split(';').map(s => s.trim()).filter(Boolean);
      const sub = $('#subIn').value.trim(), acc = $('#accentIn').value.split(/[\s;]+|,(?!\d)/).map(bare).filter(Boolean);
      const lines = $('#titleIn').value.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 2);
      const listW = wide ? 400 * u : W - 2 * m;
      const listH = items.length ? 48 * u + 31 * u + items.length * 18 * u * 1.35 + (items.length - 1) * 12 * u : 0;
      const drawList = (x, y) => {
        glass(ctx, x, y, listW, listH, 16 * u, 'rgba(22,22,22,.75)');
        setFont(ctx, 700, 13 * u, 1.3 * u); ctx.fillStyle = col; ctx.textBaseline = 'middle';
        ctx.fillText('ЧТО НОВОГО', x + 24 * u, y + 30 * u);
        setFont(ctx, 600, 18 * u); let yy = y + 55 * u;
        items.forEach(it => {
          const lh = 18 * u * 1.35;
          ctx.fillStyle = col; ctx.fillRect(x + 24 * u, yy + lh / 2 - 1.5 * u, 14 * u, 3 * u);
          ctx.fillStyle = '#FFF'; ctx.fillText(it, x + 50 * u, yy + lh / 2); yy += lh + 12 * u;
        });
      };
      let y = H - m;
      if (items.length && !wide) { y -= listH; drawList(m, y); y -= 24 * u; }
      if (items.length && wide) drawList(W - m - listW, H - m - 44 * u - listH);
      if (meta.length) {
        const mh2 = 36 * u; y -= mh2; let x = m;
        setFont(ctx, 600, 16 * u);
        meta.forEach(chip => {
          const w = ctx.measureText(chip).width + 28 * u;
          glass(ctx, x, y, w, mh2, 8 * u);
          ctx.fillStyle = '#FFF'; ctx.textBaseline = 'middle'; ctx.fillText(chip, x + 14 * u, y + mh2 / 2 + u); x += w + 8 * u;
        });
        y -= 18 * u;
      }
      if (sub) {
        setFont(ctx, 500, 22 * u); ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.textBaseline = 'middle';
        textShadow(true); ctx.fillText(sub, m, y - 11 * u); textShadow(false); y -= 22 * u * 1.5 + 12 * u;
      }
      const ts = 58 * u * tn('tnSize') / 100, lh = ts * 1.08;
      y -= lh * lines.length;
      setFont(ctx, 800, ts, -ts * .035); ctx.textBaseline = 'middle';
      if (lines.length) {
        const w = Math.min(W - m, Math.max(...lines.map(l => ctx.measureText(l).width)));
        read = { title: readability(ctx, m, y, w, lh * lines.length, '#FFFFFF'), accent: acc.length ? readability(ctx, m, y, w, lh * lines.length, col) : null, fits: Math.max(...lines.map(l => ctx.measureText(l).width)) <= W - 2 * m };
      }
      textShadow(true);
      lines.forEach((ln, i) => {
        let x = m;
        ln.split(' ').forEach((word, wi, arr) => {
          ctx.fillStyle = acc.includes(bare(word)) ? col : '#FFF';
          const piece = word + (wi < arr.length - 1 ? ' ' : '');
          ctx.fillText(piece, x, y + i * lh + lh / 2); x += ctx.measureText(piece).width;
        });
      });
      textShadow(false);
      const tag = $('#tagIn').value.trim().toUpperCase();
      if (tag) drawBadge(ctx, badge, tag, m, y - 16 * u, u, tpl === 'tech' ? '#E5B93A' : col);
    }
    showRead(read);
    if (st.grid) {  // поля 64u и зоны знака/домена
      ctx.save(); ctx.strokeStyle = 'rgba(82,176,247,.9)'; ctx.lineWidth = Math.max(1, u * 1.5); ctx.setLineDash([8 * u, 6 * u]);
      ctx.strokeRect(m, m, W - 2 * m, H - 2 * m);
      ctx.fillStyle = 'rgba(82,176,247,.18)'; ctx.fillRect(m, m, mw, mh);
      ctx.restore();
    }
    ctx.letterSpacing = '0px';
  }
  function showRead(r) {
    const el = $('#tnRead'), bad = [];
    if (!r || !r.title) { el.textContent = ''; el.classList.remove('is-bad'); return; }
    if (!r.fits) bad.push('заголовок не помещается — сократи или уменьши размер');
    if (r.title < 3) bad.push('заголовок теряется на фоне');
    if (r.accent && r.accent < 2) bad.push('акцентное слово сливается с фото');
    el.classList.toggle('is-bad', bad.length > 0);
    el.textContent = bad.length ? `Проверь: ${bad.join('; ')}.` + (r.title < 3 || (r.accent && r.accent < 2) ? ' Подвинь кадр или добавь затемнение снизу.' : '') : `Текст читается, контраст ${r.title.toFixed(1)}:1.`;
  }
  // плашка рубрики (docs/posts.md → «Плашка рубрики»); низ — на bottom
  function drawBadge(ctx, style, tag, x, bottom, u, col) {
    ctx.textBaseline = 'middle';
    if (style === 'overline') {
      setFont(ctx, 800, 19 * u, 1.8 * u); const cy = bottom - 14 * u;
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 8 * u;
      ctx.fillStyle = col; ctx.fillRect(x, cy - 1.5 * u, 24 * u, 3 * u); ctx.fillText(tag, x + 34 * u, cy + u); ctx.restore();
      return;
    }
    if (['glass', 'orange', 'stripe', 'tile'].includes(style)) {
      const s2 = style === 'tile' ? 'glass' : style;
      setFont(ctx, 700, 17 * u, 1.7 * u);
      const tw = ctx.measureText(tag).width, bh = 42 * u, pad = 16 * u, dot = 10 * u, by = bottom - bh, hasDot = s2 === 'glass';
      const w = pad * 2 + tw + (hasDot ? dot + 12 * u : 0);
      glass(ctx, x, by, w, bh, 6 * u, { glass: 'rgba(0,0,0,.55)', orange: col, stripe: 'rgba(22,22,22,.92)' }[s2]);
      if (s2 === 'stripe') { ctx.fillStyle = col; ctx.fillRect(x, by, w, 3 * u); }
      let tx = x + pad;
      if (hasDot) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(tx + dot / 2, by + bh / 2, dot / 2, 0, 7); ctx.fill(); tx += dot + 12 * u; }
      ctx.fillStyle = s2 === 'orange' ? '#161616' : '#FFF'; ctx.fillText(tag, tx, by + bh / 2 + (s2 === 'stripe' ? 2.5 * u : u));
      return;
    }
    // mark / block — знак внутри плашки на сплошном фоне
    setFont(ctx, 700, 18 * u, 1.8 * u);
    const tw = ctx.measureText(tag).width, bh = 58 * u, by = bottom - bh, ih = 38 * u, iw = mark.width * ih / mark.height;
    if (style === 'mark') {
      const w = 14 * u + iw + 29 * u + tw + 16 * u;
      glass(ctx, x, by, w, bh, 8 * u, 'rgba(22,22,22,.92)');
      ctx.drawImage(mark, x + 14 * u, by + (bh - ih) / 2, iw, ih);
      const lx = x + 14 * u + iw + 14 * u; ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(lx, by + 12 * u, u, bh - 24 * u);
      ctx.fillStyle = '#FFF'; ctx.fillText(tag, lx + 15 * u, by + bh / 2 + u);
    } else {
      const w = bh + 16 * u + tw + 18 * u;
      glass(ctx, x, by, w, bh, 8 * u, 'rgba(22,22,22,.92)');
      glass(ctx, x, by, bh, bh, 8 * u, col); ctx.fillRect(x + bh - 8 * u, by, 8 * u, bh);
      ctx.save(); ctx.drawImage(markInk || mark, x + (bh - iw) / 2, by + (bh - ih) / 2, iw, ih); ctx.restore();
      ctx.fillStyle = '#FFF'; ctx.fillText(tag, x + bh + 16 * u, by + bh / 2 + u);
    }
  }

  if (location.protocol === 'file:') $('#dlNote').textContent = 'Страница открыта как файл — браузер не даст скачать PNG. Запусти: python -m http.server и открой http://localhost:8000 (или загрузи свой скриншот).';
  $('#dl').addEventListener('click', () => {
    try {
      const a = document.createElement('a');
      a.download = `bw-${st.tpl}-${st.w}x${st.h}.png`; a.href = $('#post').toDataURL('image/png'); a.click();
      $('#dlNote').textContent = '';
    } catch {
      $('#dlNote').textContent = 'Браузер не даёт экспортировать картинки, открытые с диска (file://). Запусти страницу через сервер (python -m http.server) или загрузи свой скриншот.';
    }
  });

  // ---------- генератор иконок (docs/social.md), те же пропорции, что в tools/build.py ----------
  const ic = { style: 'photo', shape: 'circle', color: 'white', img: null, focus: [.5, .5], name: BGS[0].id, warm: true };
  const press = (box, b) => $$('button', box).forEach(x => x.setAttribute('aria-pressed', x === b));
  const shapePath = (ctx, S, shape) => { ctx.beginPath(); if (shape === 'circle') ctx.arc(S / 2, S / 2, S / 2, 0, 7); else ctx.roundRect(0, 0, S, S, shape === 'round' ? S * .22 : 0); };
  const tinted = {};
  function markIn(color) {  // знак в цвете гаммы
    if (color === 'white') return mark;
    if (!tinted[color]) {
      const c = document.createElement('canvas'); c.width = mark.width; c.height = mark.height;
      const x = c.getContext('2d'); x.drawImage(mark, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = ACCENTS[color]; x.fillRect(0, 0, c.width, c.height);
      tinted[color] = c;
    }
    return tinted[color];
  }

  function paintIcon(cv, S, shape, o = { ...ic, zoom: $('#icZoom').value / 100, dim: $('#icDim').value, br: $('#icBr').value, blur: $('#icBlur').value }) {
    cv.width = cv.height = S;
    const ctx = cv.getContext('2d');
    if (shape) { shapePath(ctx, S, shape); ctx.clip(); }
    ctx.fillStyle = '#161616'; ctx.fillRect(0, 0, S, S);
    if (o.style !== 'flat') {
      paintShot(ctx, o.img, S, S, o.blur * S / 512, o.focus, o.zoom, { sep: o.warm ? 22 : 0, br: o.br });
      ctx.fillStyle = `rgba(22,22,22,${o.dim / 100})`; ctx.fillRect(0, 0, S, S);
    }
    const m = markIn(o.color), h = S * $('#icSize').value / 100, w = m.width * h / m.height;
    ctx.save();
    if (o.style !== 'flat') { ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = S * .06; ctx.shadowOffsetY = S * .012; }
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(m, (S - w) / 2, (S - h) / 2, w, h); ctx.restore();
  }
  function drawIcons() {
    if (!ic.img || !mark) return;
    paintIcon($('#icMain'), 1024, ic.shape);
    // мелкие размеры уменьшаем из большого — как это делает Telegram
    $('#icSizes').replaceChildren(...[96, 48, 32].map(px => {
      const cv = document.createElement('canvas'), k = devicePixelRatio || 1; cv.width = cv.height = Math.round(px * k); cv.style.width = cv.style.height = `${px}px`;
      const c = cv.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage($('#icMain'), 0, 0, cv.width, cv.height);
      const f = document.createElement('figure'); f.append(cv, `${px}px`); return f;
    }));
  }
  // набор каналов: одинаковый формат на каждом фоне; клик переносит фон в генератор
  async function drawChannels() {
    const figs = await Promise.all(BGS.map(async (b, i) => {
      const cv = document.createElement('canvas');
      paintIcon(cv, 256, 'circle', { style: 'photo', color: 'white', img: await load(b.src), focus: b.icon, zoom: 1, dim: b.dim, br: b.ibr, blur: 0, warm: b.accent === 'orange' });
      const f = document.createElement('figure'); f.append(cv, b.name); f.style.cursor = 'pointer'; f.style.width = '112px'; f.style.textAlign = 'center';
      f.addEventListener('click', () => $$('button', $('#icBgs'))[i].click()); return f;
    }));
    $('#icons').replaceChildren(...figs);
  }
  async function pickIconBg(i) {
    ic.img = await load(BGS[i].src); ic.focus = [...BGS[i].icon]; ic.name = BGS[i].id;
    ic.warm = BGS[i].accent === 'orange'; ic.dim = BGS[i].dim; $('#icDim').value = ic.dim; $('#icBr').value = BGS[i].ibr;
    drawIcons();
  }
  $('#icBgs').innerHTML = thumbs();
  $('#icBgs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { press($('#icBgs'), b); pickIconBg($$('button', $('#icBgs')).indexOf(b)); } });
  $('#icUpload').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    try { ic.img = await load(URL.createObjectURL(f)); } catch { $('#icNote').textContent = 'Не удалось открыть файл — нужна картинка PNG, JPG или WebP.'; return; }
    ic.focus = [.5, .5]; ic.name = 'custom'; ic.warm = false; $('#icBr').value = 110; $('#icDim').value = 10; $('#icNote').textContent = ''; press($('#icBgs'), null); drawIcons();
  });
  // цветной знак на картинке сливается с фоном — разрешён только на тёмном
  const syncColor = () => $$('button', $('#icColor')).forEach(b => { b.disabled = ic.style !== 'flat' && b.dataset.v !== 'white'; b.setAttribute('aria-pressed', b.dataset.v === ic.color); });
  syncColor();
  $('#icStyle').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    press($('#icStyle'), b); ic.style = b.dataset.v;
    const flat = ic.style === 'flat';
    $('#icPhoto').hidden = flat;
    ic.color = flat ? 'orange' : 'white'; syncColor(); drawIcons();
  });
  $('#icColor').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { press($('#icColor'), b); ic.color = b.dataset.v; drawIcons(); } });
  $('#icShape').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { press($('#icShape'), b); ic.shape = b.dataset.v; drawIcons(); } });
  ['icZoom', 'icBr', 'icDim', 'icBlur', 'icSize'].forEach(id => $('#' + id).addEventListener('input', drawIcons));
  dragFrame($('#icMain'), () => ic.style !== 'flat' && ic.img && { img: ic.img, zoom: $('#icZoom').value / 100, focus: ic.focus, W: 1, H: 1 }, f => { ic.focus = f; drawIcons(); });
  if (location.protocol === 'file:') $('#icNote').textContent = 'Страница открыта как файл — браузер не даст скачать PNG. Запусти python -m http.server и открой http://localhost:8000.';
  $('#icDl').addEventListener('click', () => {
    try {
      const cv = document.createElement('canvas'); paintIcon(cv, +$('#icPx').value, $('#icCut').checked ? ic.shape : '');
      const a = document.createElement('a'); a.download = `bw-icon-${ic.style === 'flat' ? 'flat' : ic.name}-${cv.width}.png`; a.href = cv.toDataURL('image/png'); a.click();
    } catch { $('#icNote').textContent = 'Не удалось сохранить: открой страницу через http://localhost:8000, а не как файл.'; }
  });

  Promise.all([load('logo/bw-mark-white.png'), load('logo/bw-mark-small-ink.png'),
    document.fonts.load('800 40px Manrope'), document.fonts.load('700 20px Manrope'), document.fonts.load('600 20px Manrope'), document.fonts.load('500 20px Manrope')])
    .then(async ([m, mi]) => { mark = m; markInk = mi; resetTune(); await applyTpl('news'); await pickIconBg(0); await drawChannels(); })
    .catch(err => console.error('Брендбук: не загрузились ассеты', err));
})();
