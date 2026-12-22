"""Собирает backgrounds/ — фоны-заглушки без виньетки — из source/ (docs/backgrounds.md).

    python tools/backgrounds.py

Виньетка не обрезается, а обращается: профиль затемнения измерен по ровному небу и снимается
делением. Где исходник ушёл в чёрный, деталей уже нет — там останется чёрное.
"""
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / "source", ROOT / "backgrounds"

# Кадры Lore: одинаковая внутренняя тень ~70px. Яркость неба VineWood от края, доля от чистой.
DIST = [0, 2, 5, 10, 15, 20, 30, 40, 50, 60, 70]
GAIN = np.array([[.655, .663, .682, .725, .761, .808, .878, .933, .969, .996, 1],
                 [.545, .555, .585, .645, .700, .748, .845, .915, .967, .990, 1],
                 [.310, .325, .370, .445, .540, .630, .750, .868, .930, .985, 1]])


def load(name):
    return np.asarray(Image.open(SRC / name).convert("RGB")).astype(np.float32)


def fix_inner_shadow(a):
    h, w = a.shape[:2]
    dx = np.minimum(np.arange(w), np.arange(w)[::-1])
    dy = np.minimum(np.arange(h), np.arange(h)[::-1])
    out = a.copy()
    for c in range(3):
        gx, gy = np.interp(dx, DIST, GAIN[c]), np.interp(dy, DIST, GAIN[c])
        out[..., c] = a[..., c] / np.maximum(gy[:, None] * gx[None, :], .12)
    return out


def fix_top_glow(a, ref_y=205, sky=(300, 1000)):
    """Legendary: светлая кайма сверху (режим «экран»), к боковым краям слабее."""
    ref = np.median(a[ref_y - 5:ref_y + 5, sky[0]:sky[1]], axis=(0, 1))
    rows = np.median(a[:ref_y, sky[0]:sky[1]], axis=1)
    k = np.clip(1 - (255 - rows) / (255 - ref), 0, 1)                       # сила каймы по строкам
    w = a.shape[1]
    top = a[:30].mean((0, 2))
    clear = [x for x in range(0, w, 20) if x < 1650 or x > 1800]             # без столба
    side = np.interp(np.arange(w), clear, [np.median(top[max(0, x - 10):x + 10]) for x in clear])
    base = ref.mean()
    side = np.clip((side - base) / (np.median(top[sky[0]:sky[1]]) - base), 0, 1.15)
    out = a.copy()
    kk = np.clip(k[:, None, :] * side[None, :, None], 0, .9)
    out[:ref_y] = 255 - (255 - a[:ref_y]) / (1 - kk)
    return out


def fix_side_falloff(a, edge=.78, dist=240):
    """palms-road: широкое мягкое потемнение у левого и правого края."""
    w = a.shape[1]
    t = np.clip(np.minimum(np.arange(w), np.arange(w)[::-1]) / dist, 0, 1)
    return a / (edge + (1 - edge) * t * (2 - t))[None, :, None]


def tone(ramp, amount, gamma=1.0):
    """Перекраска в гамму: яркость -> цвет по опорным точкам ramp, amount — доля нового цвета."""
    pts = np.array([[int(h[i:i + 2], 16) for i in (1, 3, 5)] for h in ramp], np.float32)
    xs = np.linspace(0, 1, len(ramp))

    def apply(a):
        a = np.clip(a, 0, 255)
        y = (a @ np.array([.40, .45, .15], np.float32) / 255) ** gamma
        new = np.stack([np.interp(y, xs, pts[:, c]) for c in range(3)], -1)
        return a * (1 - amount) + new * amount
    return apply


NIGHT = tone(["#07060F", "#2A2148", "#5B4796", "#A58BDD", "#E6DAFF"], .94, 1.15)
GREEN = tone(["#0A140C", "#2F5034", "#6C9A62", "#B4D48C", "#EEF8C8"], .80, .9)


def chain(*fs):
    def run(a):
        for f in fs:
            a = f(a)
        return a
    return run


# файл -> (исходник, обработка)
JOBS = {
    "ls-sunset": ("BG/Legendary.jpg", fix_top_glow),
    "vinewood": ("Lore/VineWood.jpg", fix_inner_shadow),
    "glen-park": ("Lore/Glen Park.jpg", fix_inner_shadow),
    "east-ls": ("Lore/Car in East Los Santos.jpg", fix_inner_shadow),
    "library": ("BG/image_2024-11-20_00-09-39.png", None),
    "palms-road": ("BG/IChtj7212_c (3).jpg", fix_side_falloff),
    # перекрашенные под гаммы (docs/color.md): временные, пока нет настоящих ночных и дневных кадров
    "ls-night": ("BG/Legendary.jpg", chain(fix_top_glow, NIGHT)),
    "vinewood-night": ("Lore/VineWood.jpg", chain(fix_inner_shadow, NIGHT)),
    "glen-green": ("Lore/Glen Park.jpg", chain(fix_inner_shadow, GREEN)),
}


def main():
    OUT.mkdir(exist_ok=True)
    for name, (src, fix) in JOBS.items():
        a = load(src)
        a = fix(a) if fix else a
        Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(OUT / f"{name}.jpg", quality=92)
    v = np.asarray(Image.open(OUT / "vinewood.jpg")).astype(float)
    edge, mid = np.median(v[1:4, 700:1000, 1]), np.median(v[80:120, 700:1000, 1])
    assert abs(edge / mid - 1) < .06, f"виньетка не снята: край {edge}, центр {mid}"
    print("ok")


if __name__ == "__main__":
    main()
