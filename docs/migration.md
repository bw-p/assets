# Переход SFRP → BW-P

Что меняем и что оставляем. Если чего-то нет в таблице — **оставляем как в SFRP**.

| Было (SFRP) | Стало (BW-P) | Где |
|---|---|---|
| ACCENT `#4B6B82` | `#F8A42A`, текст на нём `#161616` | pc-launcher `ui.rs`, кнопки-акценты |
| TINT `#96BDD5` | orange `#F8A42A` | акцент-текст, курсор, фокус |
| primary() hover `#47788A` | `#FFB94F` | pc-launcher |
| `O` `{68A8BA}` | `{F8A42A}` | bw-gm `colors.pwn` (раскомментировать) |
| полоса лого `0x67ACC1FF` | `0xF8A42AFF` | bw-gm `logo.pwn` |
| текст лого `SF-RP.COM` | `BW-P.NET` | bw-gm `logo.pwn` (`docs/textdraw.md`) |
| сайт primary `#AD4925` (ржавый) | `#F8A42A`, текст на нём `#161616` | `web/config/site.php` |
| сайт тёмная шкала `#141210 / #211E1A / #3C352D` (коричневая) | `#161616 / #1E1E1E / #2C2C2C` | `web/config/site.php` |
| hero `.hero-scene` сепия + коричневый градиент | `sepia(.22) saturate(1.08)` + нейтральный градиент | `web/resources/css/app.css` |
| Instrument Sans (без кириллицы) | Manrope | pc-launcher, админка сайта |
| монограмма SF | знак высотки + «Brentwood Project» | везде |
| «San Fierro **RolePlay**» | «Brentwood **Project**» | заголовки лаунчера и hero |
| `sf-rp.com ↗` в футере лаунчера | `bw-p.net ↗` | pc-launcher |
| `play.sf-rp.com:7777` | `play.bw-p.net:7777` | сайт, лаунчер |
| `ic_launcher_background #000` | `#161616` | x64mc |
| CTA Telegram `#4B6B82` | цвет Telegram, приглушённый: `#2A7BAE` | pc-launcher |

## Не меняется

Раскладки сайта и лаунчера, радиусы (сайт `.55rem / .75rem / 1rem / 1.35rem`, лаунчер 12), стекло `GLASS`, нейтрали лаунчера, белая главная кнопка сайта, анимации (подъём, `scale(.95)`, парение, кроссфейд), игровые функциональные цвета, карусель новостей, красная «Остановить».

## Порядок

1. Мод: `colors.pwn` + `logo.pwn` — игроки видят бренд первыми.
2. Лаунчер: цвета, шрифт, знак, иконка.
3. Сайт: `site.php`, hero, шапка, фавикон, тексты.
4. x64mc: иконка, загрузочный экран.
5. Соцсети: аватарки и иконки каналов в один день, затем посты по шаблонам `docs/posts.md`.
6. open.mp: содержимое `logo_320.jpg` / `banner_160.jpg` — заменено, осталось запушить.
