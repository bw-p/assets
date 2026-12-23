"""Собирает logo/ и samples/ Brentwood Project из source/.

    python tools/build.py

Знак: source/logo_superbold_ultra.png, утолщённый квадратным наращиванием на HEAVY_PCT высоты
(острые углы высоток сохраняются) — это единственная толщина знака, docs/logo.md.
Посты: шаблоны из docs/posts.md, те же, что в конструкторе index.html (js/brandbook.js).
Шрифты: fonts/Manrope-{ExtraBold,Bold,SemiBold,Medium}.ttf, если есть; иначе — замены Windows
(Segoe UI) с предупреждением: такие PNG годятся как черновик.
"""
import json
import re
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SRC, FONTS, OUT_LOGO, OUT_SAMPLE = ROOT / "source", ROOT / "fonts", ROOT / "logo", ROOT / "samples"
T = json.loads((ROOT / "tokens" / "tokens.json").read_text(encoding="utf-8"))
HEAVY_PCT = 1.0  # наращивание линий знака, % высоты; 1.3+ слипает правые грани


def hx(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


N, B, S = T["color"]["neutral"], T["color"]["accent"], T["color"]["status"]
BG, WHITE, ORANGE, WARN = hx(N["bg"]), hx(N["text"]), hx(B["orange"]["base"]), hx(S["warning"])
INK_LIGHT = hx(B["orange"]["ink"])
ACC = {k: hx(B[k]["base"]) for k in ("orange", "green", "purple")}  # гаммы, docs/color.md
FALLBACK = set()
WEIGHTS = {800: ("Manrope-ExtraBold.ttf", "seguibl.ttf"), 700: ("Manrope-Bold.ttf", "segoeuib.ttf"),
           600: ("Manrope-SemiBold.ttf", "seguisb.ttf"), 500: ("Manrope-Medium.ttf", "seguisb.ttf")}


def font(weight, size):
    own, win = WEIGHTS[weight]
    if (FONTS / own).exists():
        return ImageFont.truetype(str(FONTS / own), round(size))
    FALLBACK.add(own)
    return ImageFont.truetype("C:/Windows/Fonts/" + win, round(size))


def text_w(d, s, f, track):
    return sum(d.textlength(c, font=f) for c in s) + track * max(0, len(s) - 1)


def draw_text(d, x, y, s, f, fill, track=0.0, anchor="lm"):
    """Текст с трекингом (в px) посимвольно; anchor по вертикали — как у PIL (lm / ls)."""
    for c in s:
        d.text((x, y), c, font=f, fill=fill, anchor=anchor)
        x += d.textlength(c, font=f) + track
    return x


# ---------- знак ----------

def heavy_mark(h=2048):
    """Белая маска знака высотой h: superbold + квадратное наращивание (повтор MaxFilter(3))."""
    m = Image.open(SRC / "logo_superbold_ultra.png").convert("RGBA")
    m = m.crop(m.getchannel("A").getbbox())
    a = m.getchannel("A").resize((round(m.width * h / m.height), h), Image.LANCZOS).point(lambda v: 255 if v > 127 else 0)
    steps = round(h * HEAVY_PCT / 100 / 2)  # каждый MaxFilter(3) наращивает на 1px с каждой стороны
    pad = steps + 4
    c = Image.new("L", (a.width + 2 * pad, a.height + 2 * pad), 0)
    c.paste(a, (pad, pad))
    for _ in range(steps):
        c = c.filter(ImageFilter.MaxFilter(3))
    c = c.filter(ImageFilter.GaussianBlur(0.8))
    c = c.crop(c.getbbox())
    out = Image.new("RGBA", c.size, (255, 255, 255, 255))
    out.putalpha(c)
    return out


def tint(mark, color):
    out = Image.new("RGBA", mark.size, (*color, 255))
    out.putalpha(mark.getchannel("A"))
    return out


def fit_h(im, h):
    return im.resize((max(1, round(im.width * h / im.height)), round(h)), Image.LANCZOS)


def wordmark(size, color, accent, mark=None):
    """«Brentwood Project» живым текстом; с mark — локап (знак 1.35 кегля, отступ 0.3 знака)."""
    f = font(800, size)
    tmp = ImageDraw.Draw(Image.new("L", (1, 1)))
    tr = -0.035 * size
    wa, wb = text_w(tmp, "Brentwood ", f, tr), text_w(tmp, "Project", f, tr)
    mk, mw, gap = None, 0, 0
    if mark is not None:
        mk = fit_h(tint(mark, color), size * 1.35)
        mw, gap = mk.width, round(mk.height * 0.3)
    H = round(size * 1.45)
    im = Image.new("RGBA", (int(mw + gap + wa + wb + size * 0.2), H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if mk:
        im.paste(mk, (0, (H - mk.height) // 2), mk)
    x = draw_text(d, mw + gap, H / 2, "Brentwood ", f, color, tr)
    draw_text(d, x + tr, H / 2, "Project", f, accent, tr)
    return im


# ---------- обработка фото (docs/imagery.md) ----------

def grade(img, warm=True, br=1.0):
    """warm — сепия 22%, только для оранжевой гаммы: зелень и ночь она гасит. br — яркость фото."""
    img = img.convert("RGB").point(lambda v: min(255, round(v * br)))
    sep = img.convert("RGB", (0.393, 0.769, 0.189, 0, 0.349, 0.686, 0.168, 0, 0.272, 0.534, 0.131, 0))
    img = Image.blend(img, sep, 0.22) if warm else img
    return Image.blend(img.convert("L").convert("RGB"), img, 1.08)


def ramp(n, stops):
    out = []
    for i in range(n):
        t = i / max(1, n - 1)
        for (t0, a0), (t1, a1) in zip(stops, stops[1:]):
            if t0 <= t <= t1:
                out.append(round(255 * (a0 + (a1 - a0) * (t - t0) / ((t1 - t0) or 1))))
                break
    return out


def scrim(size, vstops, hstops=None):
    W, H = size
    v = Image.new("L", (1, H)); v.putdata(ramp(H, vstops)); v = v.resize(size)
    if hstops:  # левое затемнение под текст: берём максимум из вертикального и горизонтального
        h = Image.new("L", (W, 1)); h.putdata(ramp(W, hstops)); h = h.resize(size)
        v = ImageChops.lighter(v, h)
    s = Image.new("RGBA", size, (*BG, 255))
    s.putalpha(v)
    return s


def place(canvas, im, xy, blur, alpha=115, dy=None):
    layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    layer.alpha_composite(im, (round(xy[0]), round(xy[1])))  # paste с маской возвёл бы прозрачность в квадрат
    if blur:
        sh = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
        sh.putalpha(layer.getchannel("A").point(lambda v: v * alpha // 255).filter(ImageFilter.GaussianBlur(blur)))
        canvas.alpha_composite(sh, (0, round(dy if dy is not None else blur / 3)))
    canvas.alpha_composite(layer)


def rrect(canvas, box, r, fill):
    layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    ImageDraw.Draw(layer).rounded_rectangle([round(v) for v in box], radius=round(r), fill=fill)
    canvas.alpha_composite(layer)


# ---------- посты (docs/posts.md) ----------

GLASS = (0, 0, 0, 140)
PANEL = (22, 22, 22, 190)
SOLID = (22, 22, 22, 235)
# затемнение постов — «Светлый» из docs/posts.md: к низу под текст, слева на широком кадре
SCRIM_V = [(0, 0), (.4, 0), (1, .45)]
SCRIM_H = [(0, .15), (.55, 0), (1, 0)]
# стили плашки рубрики; в mark и block знак уходит в плашку, отдельного знака в углу нет
BADGES = ("glass", "orange", "stripe", "mark", "block", "overline", "tile")
BADGE = "mark"


def bare(w):
    """Слово без знаков по краям: внутри они важны (19:00, 2.4)."""
    return w.strip(".,;:!?«»\"()").lower()


def post(p, size, name):
    """p: dict(template, shot, tag, title, accent, sub, meta[list], items[list])."""
    W, H = size
    acc_col = ACC[p.get("theme", "orange")]
    wide = W / H > 1.4
    u = min(W, H * 16 / 9) / 1280 * (1 if wide else 1.2)  # 1 = базовый кадр 1280×720; лента — крупнее
    m = 64 * u
    tpl = p["template"]

    shot = ImageOps.fit(p["shot"], size, Image.LANCZOS, centering=p.get("focus", (0.5, 0.45)))
    if tpl == "tech":
        shot = shot.filter(ImageFilter.GaussianBlur(14 * u))
    c = grade(shot, p.get("theme", "orange") == "orange", p.get("br", 1.0)).convert("RGBA")
    if tpl == "tech":
        c.alpha_composite(Image.new("RGBA", size, (*BG, 171)))
    elif tpl == "art":
        c.alpha_composite(scrim(size, [(0, .10), (.25, .0), (.8, .0), (1, .22)]))
    else:
        c.alpha_composite(scrim(size, SCRIM_V, SCRIM_H if wide else None))

    # знак — всегда слева сверху, домен — справа снизу
    badge = p.get("badge", BADGE)
    if badge == "tile" and tpl != "art":  # знак на тёмной подложке-иконке: не рябит на фото
        ts = 92 * u
        rrect(c, (m, m, m + ts, m + ts), 20 * u, SOLID)
        mk = fit_h(tint(p["mark"], WHITE), ts * 0.6)
        c.alpha_composite(mk, (round(m + (ts - mk.width) / 2), round(m + (ts - mk.height) / 2)))
    elif tpl == "art" or badge not in ("mark", "block"):
        place(c, fit_h(tint(p["mark"], WHITE), 84 * u), (m, m), 18 * u)
    # домен, заголовок и подзаголовок — на отдельном слое: под ним мягкая тень вместо сильного затемнения
    text = Image.new("RGBA", size, (0, 0, 0, 0))
    d = ImageDraw.Draw(text)
    df = font(600, 20 * u)
    draw_text(d, W - m - text_w(d, "bw-p.net", df, 0), H - m, "bw-p.net", df, (255, 255, 255, 217), anchor="ls")
    if tpl == "art":
        place(c, text, (0, 0), 7 * u, 140, 2 * u)
        c.convert("RGB").save(OUT_SAMPLE / f"{name}.jpg", quality=90)
        return

    # список «Что нового» — справа на широком кадре, иначе в общем стеке
    items = p.get("items") or []
    list_w = 400 * u if wide else W - 2 * m
    item_f, ov_f = font(600, 18 * u), font(700, 13 * u)
    list_h = (24 * u * 2 + 13 * u + 18 * u + len(items) * 18 * u * 1.35 + (len(items) - 1) * 12 * u) if items else 0

    def draw_list(x, y):
        rrect(c, (x, y, x + list_w, y + list_h), 16 * u, PANEL)
        dd = ImageDraw.Draw(c)
        draw_text(dd, x + 24 * u, y + 24 * u + 6 * u, "ЧТО НОВОГО", ov_f, acc_col, 1.3 * u)
        yy = y + 24 * u + 13 * u + 18 * u
        for it in items:
            lh = 18 * u * 1.35
            dd.rectangle((x + 24 * u, yy + lh / 2 - 1.5 * u, x + 38 * u, yy + lh / 2 + 1.5 * u), fill=acc_col)
            draw_text(dd, x + 50 * u, yy + lh / 2, it, item_f, WHITE)
            yy += lh + 12 * u

    # стек снизу вверх: [список (узкий кадр)] [мета] [подзаголовок] [заголовок] [рубрика]
    tf, title_size = font(800, 58 * u), 58 * u
    lines = [ln.strip() for ln in p["title"].split("\n") if ln.strip()][:2]
    lh = title_size * 1.08
    sub_f = font(500, 22 * u)
    meta = p.get("meta") or []
    meta_f, meta_h = font(600, 16 * u), 36 * u

    y = H - m
    if items and not wide:
        y -= list_h
        draw_list(m, y)
        y -= 24 * u
    if items and wide:
        draw_list(W - m - list_w, H - m - 44 * u - list_h)
    if meta:
        y -= meta_h
        x = m
        for chip in meta:
            w = text_w(d, chip, meta_f, 0) + 28 * u
            rrect(c, (x, y, x + w, y + meta_h), 8 * u, GLASS)
            draw_text(ImageDraw.Draw(c), x + 14 * u, y + meta_h / 2, chip, meta_f, WHITE)
            x += w + 8 * u
        y -= 18 * u
    if p.get("sub"):
        draw_text(d, m, y - 11 * u, p["sub"], sub_f, (255, 255, 255, 235))
        y -= 22 * u * 1.5 + 12 * u
    y -= lh * len(lines)
    tr = -0.035 * title_size
    acc = [bare(w) for w in re.split(r"[\s;]+|,(?!\d)", p.get("accent") or "") if bare(w)]
    for i, ln in enumerate(lines):
        x = m
        for wi, word in enumerate(ln.split(" ")):
            col = acc_col if bare(word) in acc else WHITE
            x = draw_text(d, x, y + i * lh + lh / 2, word + (" " if wi < len(ln.split(" ")) - 1 else ""), tf, col, tr)
    place(c, text, (0, 0), 7 * u, 140, 2 * u)
    draw_badge(c, badge, p, m, y - 16 * u, u, tpl == "tech")
    c.convert("RGB").save(OUT_SAMPLE / f"{name}.jpg", quality=90)


def draw_badge(c, style, p, x, bottom, u, warn):
    """Плашка рубрики, низ — на bottom. Стили — BADGES, docs/posts.md → «Плашка рубрики»."""
    tag = p["tag"].upper()
    dot_col = WARN if warn else ACC[p.get("theme", "orange")]
    d = ImageDraw.Draw(c)
    if style == "overline":
        f = font(800, 19 * u)
        cy = bottom - 14 * u
        sh = Image.new("RGBA", c.size, (0, 0, 0, 0))
        sd = ImageDraw.Draw(sh)
        sd.rectangle((x, cy - 1.5 * u, x + 24 * u, cy + 1.5 * u), fill=(0, 0, 0, 160))
        draw_text(sd, x + 34 * u, cy, tag, f, (0, 0, 0, 160), 1.8 * u)
        c.alpha_composite(sh.filter(ImageFilter.GaussianBlur(4 * u)))
        d = ImageDraw.Draw(c)
        d.rectangle((x, cy - 1.5 * u, x + 24 * u, cy + 1.5 * u), fill=dot_col)
        draw_text(d, x + 34 * u, cy, tag, f, dot_col, 1.8 * u)
        return
    if style in ("glass", "orange", "stripe", "tile"):
        style = "glass" if style == "tile" else style
        f = font(700, 17 * u)
        tw = text_w(d, tag, f, 1.7 * u)
        bh, pad, dot = 42 * u, 16 * u, 10 * u
        by = bottom - bh
        has_dot = style == "glass"
        w = pad * 2 + tw + (dot + 12 * u if has_dot else 0)
        fill = {"glass": GLASS, "orange": (*dot_col, 255), "stripe": SOLID}[style]
        rrect(c, (x, by, x + w, by + bh), 6 * u, fill)
        d = ImageDraw.Draw(c)
        if style == "stripe":
            d.rectangle((x, by, x + w, by + 3 * u), fill=dot_col)
        tx = x + pad
        if has_dot:
            d.ellipse((tx, by + bh / 2 - dot / 2, tx + dot, by + bh / 2 + dot / 2), fill=dot_col)
            tx += dot + 12 * u
        draw_text(d, tx, by + bh / 2 + (1.5 * u if style == "stripe" else 0), tag, f, BG if style == "orange" else WHITE, 1.7 * u)
        return
    # mark / block: знак внутри плашки на сплошном фоне — не рябит на превью
    f = font(700, 18 * u)
    tw = text_w(d, tag, f, 1.8 * u)
    bh = 58 * u
    by = bottom - bh
    if style == "mark":
        mk = fit_h(tint(p["mark"], WHITE), 38 * u)
        w = 14 * u + mk.width + 14 * u + 1 * u + 14 * u + tw + 16 * u
        rrect(c, (x, by, x + w, by + bh), 8 * u, SOLID)
        c.alpha_composite(mk, (round(x + 14 * u), round(by + (bh - mk.height) / 2)))
        d = ImageDraw.Draw(c)
        lx = x + 14 * u + mk.width + 14 * u
        d.rectangle((lx, by + 12 * u, lx + 1 * u, by + bh - 12 * u), fill=(255, 255, 255, 50))
        draw_text(d, lx + 15 * u, by + bh / 2, tag, f, WHITE, 1.8 * u)
    else:  # block: оранжевый квадрат со знаком + тёмная часть с текстом
        mk = fit_h(tint(p["mark"], BG), 38 * u)
        w = bh + 16 * u + tw + 18 * u
        rrect(c, (x, by, x + w, by + bh), 8 * u, SOLID)
        rrect(c, (x, by, x + bh, by + bh), 8 * u, (*dot_col, 255))
        ImageDraw.Draw(c).rectangle((x + bh - 8 * u, by, x + bh, by + bh), fill=(*dot_col, 255))
        c.alpha_composite(mk, (round(x + (bh - mk.width) / 2), round(by + (bh - mk.height) / 2)))
        draw_text(ImageDraw.Draw(c), x + bh + 16 * u, by + bh / 2, tag, f, WHITE, 1.8 * u)


def badge_sheet(shot, mark):
    """samples/badges/: один пост «Новость» в каждом стиле + лист сравнения с превью 300px."""
    out = OUT_SAMPLE / "badges"
    out.mkdir(exist_ok=True)
    names = {"glass": "A · Стекло + точка", "orange": "B · Оранжевая", "stripe": "C · Тёмная с полосой",
             "mark": "D · Знак в плашке", "block": "E · Оранжевый блок со знаком", "overline": "F · Надзаголовок", "tile": "G · Знак на подложке + стекло"}
    tiles = []
    for st in BADGES:
        post({"template": "news", "shot": shot, "br": 1.45, "mark": mark, "badge": st, "tag": "Новость",
              "title": "Мы переезжаем:\nтеперь мы Brentwood Project", "accent": "Brentwood",
              "sub": "Аккаунты, имущество и донат сохранятся"}, (1280, 720), f"badges/post-{st}")
        tiles.append((names[st], Image.open(out / f"post-{st}.jpg")))
    TW, PW = 620, 300
    sheet = Image.new("RGB", (2 * (TW + PW + 30) + 30, 4 * (349 + 56) + 30), BG)
    d = ImageDraw.Draw(sheet)
    lf = font(700, 18)
    for i, (label, im) in enumerate(tiles):
        x, y = 30 + (i % 2) * (TW + PW + 30), 30 + (i // 2) * (349 + 56)
        sheet.paste(im.resize((TW, 349), Image.LANCZOS), (x, y + 30))
        sheet.paste(im.resize((PW, 169), Image.BILINEAR), (x + TW + 10, y + 30))
        draw_text(d, x, y + 12, label, lf, WHITE)
        draw_text(d, x + TW + 10, y + 12, "превью 300px", font(600, 14), hx(N["muted"]))
    sheet.save(OUT_SAMPLE / "badge-variants.jpg", quality=90)


# ---------- иконки, аватарка (docs/social.md) ----------

def icon(shot, mark, name, focus, dim, warm=True, size=512, mark_h=0.68, br=1.0):
    """Единый формат каналов: чёткая светлая картинка (br, dim), белый знак 68%. Меняется только картинка."""
    c = grade(ImageOps.fit(shot, (size, size), Image.LANCZOS, centering=focus), warm, br).convert("RGBA")
    c.alpha_composite(Image.new("RGBA", c.size, (*BG, round(255 * dim))))
    mk = fit_h(tint(mark, WHITE), size * mark_h)
    place(c, mk, ((size - mk.width) / 2, (size - mk.height) / 2), size * 0.03, 153, size * 0.012)
    c.convert("RGB").save(OUT_SAMPLE / name, quality=92)
    return c


def app_icon(mark, photo=None, size=512):
    """Скруглённый квадрат: оранжевый знак на #161616 или белый на картинке (photo — готовая иконка)."""
    c = Image.new("RGBA", (size, size), (*BG, 255)) if photo is None else photo.copy()
    if photo is None:
        mk = fit_h(tint(mark, ORANGE), size * 0.68)
        c.alpha_composite(mk, ((size - mk.width) // 2, (size - mk.height) // 2))
    mask = Image.new("L", (size * 4, size * 4), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size * 4 - 1, size * 4 - 1), radius=round(size * 0.88), fill=255)
    c.putalpha(mask.resize((size, size), Image.LANCZOS))
    c.save(OUT_SAMPLE / ("icon-app.png" if photo is None else "icon-app-photo.png"))


def openmp(shot, mark, theme, dim, br):
    """Список open.mp: баннер виден полосой 4:1 по центру, лого — круг ~68px поверх него слева.
    Поэтому баннер без текста и знака, а знак на лого крупнее обычного."""
    sfx = "" if theme == "orange" else f"-{theme}"
    warm = theme == "orange"
    shot = shot.convert("RGB").point(lambda v: min(255, round(v * br)))
    grade(ImageOps.fit(shot, (1280, 720), Image.LANCZOS), warm).save(OUT_SAMPLE / f"openmp-banner_160{sfx}.jpg", quality=92)
    icon(shot, mark, f"openmp-logo_320{sfx}.jpg", (0.5, 0.5), dim, warm, 1280, 0.72)


def main():
    OUT_LOGO.mkdir(exist_ok=True)
    OUT_SAMPLE.mkdir(exist_ok=True)
    for old in list(OUT_LOGO.glob("bw-plate*")):
        old.unlink()  # плашка — только игровой TD (docs/textdraw.md), файлов вне игры нет
    mark = heavy_mark()

    for col_name, col in {"orange": ORANGE, "white": WHITE, "ink": BG}.items():
        fit_h(tint(mark, col), 1024).save(OUT_LOGO / f"bw-mark-{col_name}.png")
        fit_h(tint(mark, col), 256).save(OUT_LOGO / f"bw-mark-small-{col_name}.png")
    fav = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    ImageDraw.Draw(fav).rounded_rectangle((0, 0, 63, 63), radius=12, fill=BG)
    fm = fit_h(tint(mark, ORANGE), 46)
    fav.alpha_composite(fm, ((64 - fm.width) // 2, 9))
    fav.save(OUT_LOGO / "favicon-64.png")
    wordmark(96, WHITE, ORANGE).save(OUT_LOGO / "bw-wordmark-dark-bg.png")
    wordmark(96, BG, INK_LIGHT).save(OUT_LOGO / "bw-wordmark-light-bg.png")
    for k in ("green", "purple"):
        fit_h(tint(mark, ACC[k]), 1024).save(OUT_LOGO / f"bw-mark-{k}.png")
        wordmark(96, WHITE, ACC[k], mark).save(OUT_LOGO / f"bw-lockup-dark-bg-{k}.png")
        wordmark(96, BG, hx(B[k]["ink"]), mark).save(OUT_LOGO / f"bw-lockup-light-bg-{k}.png")
    wordmark(96, WHITE, ORANGE, mark).save(OUT_LOGO / "bw-lockup-dark-bg.png")
    wordmark(96, BG, INK_LIGHT, mark).save(OUT_LOGO / "bw-lockup-light-bg.png")

    # фоны-заглушки без виньетки: docs/backgrounds.md, собирает tools/backgrounds.py
    img = lambda n: Image.open(ROOT / "backgrounds" / f"{n}.jpg")
    sunset, palms, vine = img("ls-sunset"), img("palms-road"), img("vinewood")
    glen, car, room = img("glen-park"), img("east-ls"), img("library")
    night, vine_night = img("ls-night"), img("vinewood-night")
    base = {"mark": mark}
    posts = [
        ("news", sunset, (1280, 720), "post-news", dict(br=1.45, tag="Новость", title="Мы переезжаем:\nтеперь мы Brentwood Project", accent="Brentwood", sub="Аккаунты, имущество и донат сохранятся")),
        ("update", car, (1280, 720), "post-update", dict(br=1.35, tag="Обновление 2.4", title="Трупы, медики\nи новая смерть", accent="смерть", focus=(0, 0.45),
                                                          items=["Тело остаётся на месте после /death", "Медики могут реанимировать", "Новая команда /examine", "Исправлено 37 ошибок"])),
        ("event", vine_night, (1280, 720), "post-event", dict(br=.80, theme="purple", tag="Ивент", title="Ночь в Вайнвуде", accent="Вайнвуде", sub="Гонки по холмам и вечеринка у знака",
                                                         meta=["Суббота · 20:00", "Вайнвуд", "Призы $50 000"])),
        ("recruit", palms, (1080, 1350), "post-recruit", dict(theme="green", tag="Набор", title="LSPD ищет\nновых офицеров", accent="LSPD", sub="Обучение с нуля, карьера до капитана",
                                                               meta=["От 2 уровня", "Без варнов", "Заявка на форуме"])),
        ("contest", glen, (1080, 1080), "post-contest", dict(br=1.30, focus=(.35, .45), tag="Конкурс", title="Лучший скриншот\nнедели", accent="скриншот",
                                                              meta=["Приз 500 BW-коинов", "До 28 декабря"])),
        ("tech", room, (1280, 720), "post-tech", dict(br=1.40, tag="Техработы", title="Сервер обновляется", accent="", sub="Лаунчер скачает обновление сам",
                                                       meta=["21 декабря", "04:00 – 06:00 МСК"])),
        ("art", sunset, (1280, 720), "post-art", dict(br=1.45, tag="", title="")),
    ]
    for tpl, shot, size, name, p in posts:
        post({**base, **p, "template": tpl, "shot": shot}, size, name)

    badge_sheet(sunset, mark)
    for old in OUT_SAMPLE.glob("icon-*.png"):
        old.unlink()
    # фон: (гамма, фокус по x, яркость, затемнение) — те же значения в BGS, js/brandbook.js
    for n, (theme, fx, br, dim) in {
        "ls-sunset": ("orange", 0.45, 1.3, 0.08),
        "vinewood": ("orange", 0.42, 0.95, 0.18),
        "glen-park": ("orange", 0.35, 1.25, 0.08),
        "palms-road": ("green", 0.53, 0.95, 0.18),
        "east-ls": ("orange", 0.05, 1.3, 0.08),
        "library": ("orange", 0.03, 1.3, 0.08),
        "ls-night": ("purple", 0.45, 1.5, 0.0),
        "vinewood-night": ("purple", 0.42, 0.9, 0.12),
        "glen-green": ("green", 0.35, 1.2, 0.1),
    }.items():
        done = icon(img(n), mark, f"icon-{n}.png", (fx, 0.5), dim, theme == "orange", br=br)
        if n == "ls-sunset":
            app_icon(mark, done)
    app_icon(mark)
    openmp(sunset, mark, "orange", .08, 1.35)
    openmp(palms, mark, "green", .18, 1.0)
    openmp(night, mark, "purple", 0, 1.45)

    if FALLBACK:
        print("ВНИМАНИЕ: нет fonts/" + ", fonts/".join(sorted(FALLBACK)) + " — текст набран Segoe UI, PNG только как черновик.")
    print("ok")


if __name__ == "__main__":
    main()
