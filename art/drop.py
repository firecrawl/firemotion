# /// script
# requires-python = ">=3.12"
# dependencies = ["numpy==2.3.5", "pillow==12.0.0"]
# ///
"""Paints the pieces of the `drop` preset into assets/drop: flat shapes whose shading breaks up into grain.

Run: uv run art/drop.py. Prints each object's outline, which films/firemotion/drop.blood uses to rest it on the floor.
"""

import math
import pathlib

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = pathlib.Path(__file__).parent.parent / "assets/drop"
SIZE = 900
FINE = 2
rng = np.random.default_rng(7)

CREAM, RUST, SUN = (247, 240, 219), (214, 66, 38), (255, 199, 40)
INK, PETROL, STEEL, COFFEE = (24, 22, 28), (11, 62, 72), (150, 152, 142), (70, 34, 22)


def blur(a, r):
    image = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
    return np.asarray(image.filter(ImageFilter.GaussianBlur(r)), dtype=np.float32) / 255


def grain(h, w, size=1.0):
    """Even noise from 0 to 1 in specks of about `size` pixels."""
    n = rng.random((max(1, round(h / size)), max(1, round(w / size))), dtype=np.float32)
    if size == 1:
        return n
    image = Image.fromarray((n * 255).astype(np.uint8)).resize((w, h), Image.Resampling.BICUBIC)
    return np.asarray(image, dtype=np.float32) / 255


def cloud(h, w, x, y):
    """Soft noise with features `x` by `y` pixels, spread over 0 to 1."""
    n = rng.random((max(2, round(h / y)), max(2, round(w / x))), dtype=np.float32)
    image = Image.fromarray((n * 255).astype(np.uint8)).resize((w, h), Image.Resampling.BICUBIC)
    a = np.asarray(image, dtype=np.float32) / 255
    return (a - a.min()) / (a.max() - a.min())


class Art:
    """A see-through sheet. Points are in units with the middle at 0, 0, turned by `lean` degrees."""

    def __init__(self, lean=0.0, size=SIZE):
        self.n = size
        self.rgb = np.zeros((size, size, 3), np.float32)
        self.a = np.zeros((size, size), np.float32)
        self.c, self.s = math.cos(math.radians(lean)), math.sin(math.radians(lean))
        self.noise = grain(size, size, 1.6)

    def mask(self, pts):
        big = Image.new("L", (self.n * FINE, self.n * FINE))
        m = self.n * FINE / 2
        turned = [(m + (x * self.c - y * self.s) * FINE, m + (x * self.s + y * self.c) * FINE) for x, y in pts]
        ImageDraw.Draw(big).polygon(turned, fill=255)
        small = big.resize((self.n, self.n), Image.Resampling.LANCZOS)
        return np.asarray(small, dtype=np.float32) / 255

    def paint(self, m, colour):
        c = np.array(colour, np.float32) / 255
        m3 = m[..., None]
        out = m + self.a * (1 - m)
        self.rgb = np.where(out[..., None] > 0, (c * m3 + self.rgb * (self.a * (1 - m))[..., None]) / np.maximum(out, 1e-6)[..., None], 0)
        self.a = out

    def shape(self, pts, colour, dark=None, light=None, deep=60, cut=None):
        """A flat shape. `dark` gathers in grain at the lower right, `light` at the upper left."""
        m = self.mask(pts)
        if cut is not None:
            m = m * cut
        self.paint(m, colour)
        for tone, way in ((light, -1), (dark, 1)):
            if tone is None:
                continue
            d = round(deep * (0.62 if way > 0 else 0.4)) * way
            moved = np.roll(blur(m, deep * 0.28), (-d, -round(d * 0.55)), (0, 1))
            near = np.clip(1.08 - moved * 1.15, 0, 1) ** 1.5
            speck = np.clip((near * 1.25 - self.noise) * 7, 0, 1)
            self.paint(m * speck * (0.95 if way > 0 else 0.8), tone)
        # A little of everything is worn off, as in a print.
        worn = np.clip((self.noise - 0.975) * 40, 0, 1) * m
        self.paint(worn * 0.35, CREAM if sum(colour) < 420 else INK)
        return m

    def save(self, name):
        rgba = np.dstack([self.rgb, self.a])
        image = Image.fromarray((np.clip(rgba, 0, 1) * 255 + 0.5).astype(np.uint8), "RGBA")
        image.save(OUT / f"{name}.png", optimize=True)
        return self


def oval(x, y, rx, ry, a0=0, a1=360, n=72):
    return [(x + rx * math.cos(math.radians(a0 + (a1 - a0) * i / n)), y + ry * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


# The chip knocked out of the bulb, and where its middle is.
CHIP, CHIP_AT = [(-96, 40), (-110, -90), (120, -90), (92, 10), (60, 30), (18, 22), (-20, 58)], (-20, -138)


def ring(x, y, rx, ry, thick, a0=0, a1=360):
    return oval(x, y, rx, ry, a0, a1) + oval(x, y, rx - thick, ry - thick, a0, a1)[::-1]


def bar(x0, y0, x1, y1, w, end=None):
    end = w if end is None else end
    d = math.hypot(x1 - x0, y1 - y0)
    nx, ny = (y0 - y1) / d, (x1 - x0) / d
    return [(x0 + nx * w / 2, y0 + ny * w / 2), (x1 + nx * end / 2, y1 + ny * end / 2), (x1 - nx * end / 2, y1 - ny * end / 2), (x0 - nx * w / 2, y0 - ny * w / 2)]


def rounded(x0, y0, x1, y1, r):
    return oval(x1 - r, y1 - r, r, r, 0, 90, 12) + oval(x0 + r, y1 - r, r, r, 90, 180, 12) + oval(x0 + r, y0 + r, r, r, 180, 270, 12) + oval(x1 - r, y0 + r, r, r, 270, 360, 12)


def mug():
    """On its side, mouth to the left, handle in the air."""
    a = Art(-4)
    a.shape(ring(35, -165, 105, 120, 40, 175, 365), RUST, (110, 22, 24), (244, 122, 84), 40)
    body = a.shape([(-230, -165), (150, -165), *oval(150, -115, 80, 50, -90, 0, 14), *oval(150, 115, 80, 50, 0, 90, 14), (-230, 165)], RUST, (110, 22, 24), (244, 122, 84), 120)
    a.shape([(-110, -400), (-22, -400), (-22, 400), (-110, 400)], CREAM, (176, 158, 128), None, 120, body)
    a.shape([(-2, -400), (12, -400), (12, 400), (-2, 400)], PETROL, cut=body)
    for y in (-105, -35, 35, 105):
        a.shape([(-66, y - 27), (-40, y), (-66, y + 27), (-92, y)], PETROL, cut=body)
    a.shape(oval(118, -8, 34, 34), SUN, (222, 128, 20), None, 34, body)
    a.shape(oval(-230, 0, 46, 165), CREAM, (176, 158, 128), None, 60)
    mouth = a.shape(oval(-232, 0, 34, 146), (44, 26, 26))
    a.shape([(-300, 40), (-180, 62), (-180, 200), (-300, 200)], COFFEE, None, (128, 70, 40), 40, mouth)
    return a


def bulb(chip=None):
    """On its side, screw to the right, leaning on its glass."""
    a = Art(12)
    glass = [*oval(-90, 0, 180, 180, 48, 312, 60), (70, -112), (128, -74), (150, -66), (150, 66), (128, 74), (70, 112)]
    whole = a.shape(glass, SUN, (226, 112, 18), (255, 232, 150), 150)
    a.shape(ring(-90, 0, 142, 142, 20, 186, 232), CREAM, cut=whole)
    a.shape(ring(-90, 0, 142, 142, 20, 172, 180), CREAM, cut=whole)
    for y in (-26, 26):
        a.shape(bar(150, y * 0.7, -30, y, 7), PETROL)
    zig = [(-30, -26), (-62, -48), (-50, -14), (-84, -18), (-60, 10), (-88, 26), (-50, 24), (-30, 26)]
    for (x0, y0), (x1, y1) in zip(zig, zig[1:]):
        a.shape(bar(x0, y0, x1, y1, 7), RUST)
    a.shape(rounded(144, -72, 272, 72, 14), STEEL, (62, 66, 68), (222, 222, 208), 70)
    for x in (166, 200, 234):
        a.shape([(x, -78), (x + 13, -78), (x + 23, 78), (x + 10, 78)], PETROL)
    a.shape([(272, -46), (300, -22), (300, 22), (272, 46)], INK)
    if chip:
        # The chip is the bulb's own glass, so it fits its hole.
        hole = a.mask([(x + CHIP_AT[0], y + CHIP_AT[1]) for x, y in CHIP])
        ys, xs = np.nonzero(hole * a.a > 0.5)
        cx, cy = int(xs.mean()), int(ys.mean())
        chip.rgb = a.rgb[cy - 210 : cy + 210, cx - 210 : cx + 210].copy()
        chip.a = (a.a * hole)[cy - 210 : cy + 210, cx - 210 : cx + 210].copy()
        print("chip sits at", round(cx / SIZE - 0.5, 4), round(cy / SIZE - 0.5, 4))
        rim = np.clip(np.roll(hole, (5, 3), (0, 1)) - hole, 0, 1) * a.a
        a.paint(rim, (140, 60, 14))
        a.a = a.a * (1 - hole)
    return a


def clock():
    """Tipped onto one foot, one bell gone."""
    a = Art(-17)
    for side in (-1, 1):
        a.shape(bar(side * 96, 150, side * 146, 236, 34, 22), PETROL, INK, None, 30)
    a.shape(bar(0, -170, 0, -238, 16), PETROL)
    a.shape(bar(-42, -236, 34, -244, 26), INK)
    a.shape([*oval(-104, -176, 78, 66, 142, 322, 40)], RUST, (110, 22, 24), (244, 122, 84), 46)
    a.shape(bar(92, -140, 112, -196, 14), STEEL)
    a.shape(oval(0, 0, 196, 196), PETROL, (6, 24, 34), (42, 120, 124), 120)
    a.shape(oval(0, 0, 158, 158), CREAM, (186, 168, 136), None, 90)
    for i in range(12):
        t = math.radians(i * 30)
        x, y = math.sin(t), -math.cos(t)
        far = 106 if i % 3 == 0 else 118
        a.shape(bar(x * 138, y * 138, x * far, y * far, 14 if i % 3 == 0 else 8), INK)
    a.shape(bar(8, 6, -66, -54, 17, 11), INK)
    a.shape(bar(-7, 10, 52, -98, 12, 7), INK)
    a.shape(bar(0, 0, 18, 102, 6), RUST)
    a.shape(oval(0, 0, 15, 15), RUST)
    return a


def spoon():
    a = Art(24, 420)
    a.shape(bar(-20, 0, 160, 0, 14, 24), STEEL, (62, 66, 68), (222, 222, 208), 22)
    a.shape(oval(-76, 0, 66, 40), STEEL, (62, 66, 68), (232, 232, 220), 44)
    return a


def bell():
    a = Art(28, 420)
    a.shape(oval(0, 40, 84, 78, 180, 360, 40), RUST, (110, 22, 24), (244, 122, 84), 52)
    a.shape(rounded(-94, 34, 94, 54, 9), PETROL)
    a.shape(oval(0, -44, 13, 13), SUN)
    return a


def brush(name, w, h, colour, wide, thin, floor):
    """Dry brush, dragged sideways: solid in the middle, breaking into bristle lines at both ends."""
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    u, v = np.abs(x / w - 0.5) * 2, np.abs(y / h - 0.5) * 2
    # Every bristle runs out at a place of its own, and each side of the stroke is different.
    side = np.where(x < w / 2, 0, 1)
    tufts = np.stack([np.interp(np.arange(h), np.arange(0, h + 9, 9), rng.random(len(np.arange(0, h + 9, 9)))) for _ in range(2)], 1)
    hairs = np.repeat(rng.random((h // 2 + 1, 2)), 2, 0)[:h]
    lines = np.take_along_axis(tufts * 0.6 + hairs * 0.4, side.astype(int), 1).astype(np.float32)
    reach = wide * (1 - v**4) * (0.3 + 0.85 * lines)
    body = np.clip((reach - u) * 5, 0, 1)
    dry = cloud(h, w, 90, 2.2) * 0.65 + grain(h, w, 1.5) * 0.35
    alpha = np.clip((body * thin - dry) * 9, 0, 1) * np.clip((1 - v) * 6, 0, 1)
    speck = np.clip((grain(h, w, 1.7) - 0.86) * 12, 0, 1)
    alpha = np.clip(alpha * (1 - speck * 0.8), 0, 1) * floor
    rgb = np.broadcast_to(np.array(colour, np.float32), (h, w, 3))
    image = Image.fromarray(np.dstack([rgb, alpha * 255]).astype(np.uint8), "RGBA")
    image.save(OUT / f"{name}.png", optimize=True)


def ground():
    """The one flat colour, with the tone of rolled ink and speckle all over."""
    n = 2400
    tone = cloud(n, n, 700, 420) * 0.5 + cloud(n, n, 520, 90) * 0.25 + cloud(n, n, 160, 60) * 0.12
    tone += (grain(n, n, 1.6) - 0.5) * 0.34 + (grain(n, n, 3.1) - 0.5) * 0.14
    tone = np.clip((tone - tone.mean()) / 0.62 + 0.5, 0, 1)[..., None]
    deep, pale = np.array((112, 186, 175), np.float32), np.array((166, 220, 207), np.float32)
    image = Image.fromarray((deep + (pale - deep) * tone).astype(np.uint8), "RGB")
    image.save(OUT / "ground.jpg", quality=86)


def outline(name, art):
    """The convex outline in units of the sheet, middle at 0, 0."""
    ys, xs = np.nonzero(art.a > 0.5)
    c = (xs / art.n - 0.5, ys / art.n - 0.5)
    pts = []
    for i in range(24):
        t = 2 * math.pi * i / 24
        j = int(np.argmax(c[0] * math.cos(t) + c[1] * math.sin(t)))
        p = (round(float(c[0][j]), 3), round(float(c[1][j]), 3))
        if p not in pts:
            pts.append(p)
    print(name, ", ".join(f"spot({x}, {y})" for x, y in pts))


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for make in (mug, clock, spoon, bell):
        outline(make.__name__, make().save(make.__name__))
    shard = Art(size=420)
    outline("bulb", bulb(shard).save("bulb"))
    outline("shard", shard.save("shard"))
    brush("shadow", 1200, 130, INK, 0.95, 1.05, 1.0)
    brush("spill", 1000, 134, COFFEE, 1.0, 1.35, 1.0)
    brush("shine", 1500, 190, (214, 244, 233), 1.0, 0.95, 0.75)
    ground()
