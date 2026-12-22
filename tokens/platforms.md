# Токены для платформ

Готовые фрагменты для копирования. Значения — из `tokens.json`.

## Tailwind v4 (`web/resources/css/app.css`, `web/config/site.php`)

```php
// config/site.php
'colors' => [
    'primary' => '#F8A42A',        // яркая заливка; текст на ней — #161616, не белый (text-white → text-stone-900)
    'primary_dark' => '#E08F17',
    'dark' => [
        'background' => '#161616', 'surface' => '#1E1E1E', 'border' => '#2C2C2C',
        'ink' => '#FFFFFF', 'ink_muted' => '#A3A3A3', 'ink_faint' => '#737373',
    ],
    'light' => [
        'background' => '#F7F5F2', 'surface' => '#FFFFFF', 'border' => '#E2DED8',
        'ink' => '#161616', 'ink_muted' => '#5E5A55', 'ink_faint' => '#8A857F',
    ],
],
```

```css
/* .dark .public-site — бренд-текст на тёмном: чистый оранжевый, а не смесь с ink */
.dark .public-site { --accent-ink: #F8A42A; --accent-ink-dark: #FFC873; }
.public-site       { --accent-ink: #8A5214; }
```

## egui (`pc-launcher/src/ui.rs`)

```rust
pub const BG: Color32 = rgb(0x161616);      // без изменений
pub const PANEL: Color32 = rgb(0x1e1e1e);   // без изменений
pub const FIELD: Color32 = rgb(0x212121);   // без изменений
pub const LINE: Color32 = rgb(0x2c2c2c);    // без изменений
pub const ACCENT: Color32 = rgb(0xf8a42a);  // было 0x4b6b82 — заливка кнопок, текст на ней ON_ACCENT
pub const ACCENT_HOVER: Color32 = rgb(0xffb94f); // было 0x47788a в primary()
pub const ON_ACCENT: Color32 = rgb(0x161616);    // текст и иконки на ACCENT вместо WHITE
pub const TINT: Color32 = rgb(0xf8a42a);    // было 0x96bdd5 — текст-акцент, курсор, фокус
pub const MUTED: Color32 = rgb(0xa3a3a3);
pub const LIVE: Color32 = rgb(0x5fd08a);
pub const DANGER: Color32 = rgb(0xd32f36);  // screens.rs: «Остановить»
pub const DANGER_HOVER: Color32 = rgb(0xb91c1c);
```

Шрифт: `instrument-*.ttf` → `Manrope-{Regular,Medium,SemiBold,Bold}.ttf`; имена `montserrat_*` переименовать в `manrope_*`.

## Android (`x64mc/app/src/main/res/values/colors.xml`)

```xml
<color name="bw_bg">#FF161616</color>
<color name="bw_panel">#FF1E1E1E</color>
<color name="bw_field">#FF212121</color>
<color name="bw_line">#FF2C2C2C</color>
<color name="bw_orange">#FFF8A42A</color>
<color name="bw_on_accent">#FF161616</color>
<color name="bw_green">#FF7CCB4E</color>
<color name="bw_purple">#FFB388F5</color>
<color name="bw_muted">#FFA3A3A3</color>
<color name="bw_live">#FF5FD08A</color>
<color name="bw_danger">#FFD32F36</color>
<color name="ic_launcher_background">#FF161616</color>
```

## Pawn (`bw-gm/src/code/colors.pwn`)

```pawn
#define O  "{F8A42A}"     // бренд, раскомментировать
#define OD 0xF8A42AFF
// штормовой 68A8BA закомментировать с пометкой «до ребрендинга BW-P»
```

Остальную игровую палитру (`GR`, `W`, `G`, `R`, `CG`, `CR`, `Y`…) не трогать: она уже тёплая и сочетается с оранжевым. Роли цветов — `docs/platforms.md#игра`.
