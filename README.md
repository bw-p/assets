# Brentwood Project — дизайн-код

Публичное хранилище фирменного стиля и ассетов **Brentwood Project** (bw-p.net). Это эволюция дизайна San Fierro RP: та же тёмная база, стекло, Manrope и раскладки сайта и лаунчера, но новый знак, оранжевый акцент `#F8A42A` и плашка `BW-P.NET` в HUD игры.

> ⚠️ `logo_320.jpg` и `banner_160.jpg` **не переименовывать** — это файлы open.mp. В них оранжевая версия BW-P, сезонные варианты — `samples/openmp-*-green.jpg` и `-purple.jpg` (`docs/social.md`).

**Живой брендбук:** https://bw-p.github.io/assets/ (обновляется сам после пуша в `main`). Локально — `index.html` через сервер, иначе не работает экспорт PNG:

```powershell
python -m http.server 8000
```

**ИИ-агентам:** начинать с [AGENTS.md](AGENTS.md).

## Структура

| Путь | Что |
|---|---|
| `AGENTS.md` | вход для ИИ: порядок чтения и жёсткие правила |
| `docs/` | правила: принципы, логотип, текстдравы, цвет, шрифт, сетка, компоненты, изображения, движение, тексты, платформы, посты, постеры, соцсети, переход с SFRP |
| `tokens/` | `tokens.json` (источник истины), `tokens.css`, `platforms.md` (Tailwind / egui / Android / Pawn) |
| `css/bw.css` | библиотека компонентов `.bw-*`: кнопки, поля, карточки, бейджи, toast, модалка |
| `index.html`, `css/brandbook.css`, `js/brandbook.js` | брендбук: hero сайта, HUD игры, модель лаунчера, конструктор постов и иконок |
| `posters/` | HTML-шаблоны промо-постеров 1280×720; экспорт — `tools/poster.ps1` |
| `css/launcher-mock.css` | модель окна лаунчера для брендбука и постеров |
| `backgrounds/` | 9 фонов-заглушек в трёх гаммах без виньетки (`tools/backgrounds.py`), список — `docs/backgrounds.md` |
| `logo/` | знак (heavy), словесный знак, локапы, фавикон |
| `samples/` | посты по 7 шаблонам, 7 вариантов плашки рубрики, постер, иконки каналов, иконка приложения, замены для open.mp |
| `source/` | исходники с телефона (`_Разработка/Design/BW-P`) |
| `tools/build.py` | собирает `logo/` и `samples/` из `source/` по `tokens.json` |

## Сборка ассетов

```powershell
python tools/backgrounds.py
```

```powershell
python tools/build.py
```

Нужны Pillow и NumPy. Фирменные шрифты кладутся в `fonts/`: `Manrope-{ExtraBold,Bold,SemiBold,Medium}.ttf` (OFL, Google Fonts). Без них скрипт набирает текст заменами Windows и предупреждает, что PNG — черновик.

## Что дальше

1. Векторный SVG знака heavy → пересобрать `logo/`.
2. Шрифты в `fonts/` → пересобрать `samples/` начисто.
3. Переход по `docs/migration.md`: мод → лаунчер → сайт → x64mc → соцсети → open.mp.
