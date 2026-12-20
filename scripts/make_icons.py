#!/usr/bin/env python3
"""Generate PWA icons for AMC 研題 (no external image tools needed)."""
from __future__ import annotations

import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "icons"
OUT.mkdir(exist_ok=True)
FONT_ZH = r"C:\Windows\Fonts\msjhbd.ttc"
FONT_LATIN = r"C:\Windows\Fonts\seguisb.ttf"
S = 1024


def lerp(a, b, t):
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))


def gradient_bg(size: int) -> Image.Image:
    img = Image.new("RGB", (size, size))
    px = img.load()
    c1, c2, c3 = (30, 50, 94), (17, 31, 62), (11, 22, 46)
    for y in range(size):
        for x in range(size):
            t = (x + y * 1.15) / (size * 2.15)
            col = lerp(c1, c2, min(1, t * 1.5)) if t < 0.66 else lerp(c2, c3, (t - 0.66) / 0.34)
            # subtle vignette
            dx, dy = (x - size / 2) / (size / 2), (y - size / 2) / (size / 2)
            v = min(1.0, math.sqrt(dx * dx + dy * dy) / 1.42)
            col = lerp(col, (8, 15, 32), v * 0.35)
            px[x, y] = col
    return img


def rounded_mask(size: int, radius: int) -> Image.Image:
    mask = Image.new("L", (size, size), 0)
    d = ImageDraw.Draw(mask)
    d.rounded_rectangle((0, 0, size - 1, size - 1), radius=radius, fill=255)
    return mask


def make_icon(maskable: bool = False) -> Image.Image:
    base = gradient_bg(S).convert("RGBA")
    layer = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)

    # Decorative geometry, scaled/translated for maskable safe zone.
    scale = 0.78 if maskable else 1.0
    cx = cy = S / 2

    def P(x, y):
        return (cx + (x - S / 2) * scale, cy + (y - S / 2) * scale)

    # Soft cobalt halo arc behind everything.
    for r, w, alpha in [(430, 74, 38), (318, 36, 26)]:
        rr = int(r * scale)
        box = (cx - rr, cy - rr, cx + rr, cy + rr)
        d.ellipse(box, outline=(93, 124, 255, alpha), width=max(4, int(w * scale)))

    # Thin cream orbit arc in the lower-left quadrant.
    rr = int(462 * scale)
    d.arc((cx - rr, cy - rr, cx + rr, cy + rr), start=118, end=232,
          fill=(255, 246, 230, 90), width=max(3, int(5 * scale)))

    # Coral "spark" circle at upper right.
    sx, sy = P(770, 270)
    sr = 78 * scale
    d.ellipse((sx - sr, sy - sr, sx + sr, sy + sr), fill=(240, 100, 69, 255))
    # tiny cream highlight on the spark
    hr = sr * 0.26
    d.ellipse((sx - sr * 0.34 - hr, sy - sr * 0.36 - hr, sx - sr * 0.34 + hr, sy - sr * 0.36 + hr),
              fill=(255, 248, 236, 255))

    # Teal dot lower left.
    tx, ty = P(248, 775)
    tr = 28 * scale
    d.ellipse((tx - tr, ty - tr, tx + tr, ty + tr), fill=(50, 196, 172, 255))

    # Main character with a soft shadow.
    zh_size = int(560 * scale)
    f_zh = ImageFont.truetype(FONT_ZH, zh_size)
    tx_char, ty_char = P(512, 492)
    shadow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ds = ImageDraw.Draw(shadow)
    ds.text((tx_char, ty_char + 16 * scale), "研", font=f_zh, fill=(5, 10, 24, 150), anchor="mm")
    shadow = shadow.filter(ImageFilter.GaussianBlur(16 * scale))
    base.alpha_composite(shadow)
    d.text((tx_char, ty_char), "研", font=f_zh, fill=(255, 247, 233, 255), anchor="mm")

    # Small tracked AMC wordmark beneath.
    f_en = ImageFont.truetype(FONT_LATIN, int(92 * scale))
    label = "A M C"
    ty_en = 806
    ex, ey = P(512, ty_en)
    for dx, alpha in [(-3, 26), (-2, 48)]:
        d.text((ex + dx * scale, ey), label, font=f_en, fill=(255, 247, 233, alpha), anchor="mm")
    d.text((ex, ey), label, font=f_en, fill=(255, 247, 233, 230), anchor="mm")

    # Short coral underline between character and wordmark.
    ux1, uy = P(452, 748)
    ux2, _ = P(572, 748)
    d.rounded_rectangle((ux1, uy - 4 * scale, ux2, uy + 4 * scale), radius=int(4 * scale),
                        fill=(240, 100, 69, 255))

    base.alpha_composite(layer)
    if maskable:
        return base.convert("RGB")
    base.putalpha(rounded_mask(S, 228))
    return base


def main():
    std = make_icon(False)
    std.resize((512, 512), Image.LANCZOS).save(OUT / "icon-512.png")
    std.resize((192, 192), Image.LANCZOS).save(OUT / "icon-192.png")
    # Apple touch icon: opaque square (iOS applies its own mask).
    opaque = Image.new("RGB", (S, S), (17, 31, 62))
    opaque.paste(std, (0, 0), std)
    opaque.resize((180, 180), Image.LANCZOS).save(OUT / "apple-touch-icon.png")
    maskable = make_icon(True)
    maskable.resize((512, 512), Image.LANCZOS).save(OUT / "icon-maskable-512.png")
    print("icons written:", sorted(p.name for p in OUT.glob("*.png")))


if __name__ == "__main__":
    main()
