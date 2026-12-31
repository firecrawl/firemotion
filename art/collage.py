# /// script
# requires-python = ">=3.12"
# dependencies = ["numpy==2.3.5", "pillow==12.0.0"]
# ///
"""Makes the papers of the `collage` preset in assets/collage: a creased pale sheet, an old printed map, a column of
old newsprint and the lines that turn a photo into an engraving.

Run: uv run art/collage.py. The sample portrait there is of nobody. It and the lamp were made with GPT Image 2.6.
"""

import pathlib

import numpy as np
from PIL import Image, ImageDraw, ImageFont

OUT = pathlib.Path(__file__).parent.parent / "assets/collage"
rng = np.random.default_rng(11)


def soft(a, r):
    x = np.arange(-round(3 * r), round(3 * r) + 1)
    k = np.exp(-(x**2) / (2 * r * r))
    k /= k.sum()
    for axis in (0, 1):
        a = np.apply_along_axis(lambda line: np.convolve(np.pad(line, len(x) // 2, mode="edge"), k, "valid"), axis, a)
    return a.astype(np.float32)


def cloud(n, cell):
    k = max(3, round(n / cell))
    image = Image.fromarray(rng.random((k, k), dtype=np.float32)).resize((n, n), Image.Resampling.BICUBIC)
    return np.asarray(image, np.float32)


def creased(n):
    """Paper that was balled up and flattened: flat facets meeting in soft folds, lit from the upper left."""
    small = 700
    y, x = np.mgrid[0:small, 0:small].astype(np.float32)
    warp = 46
    x, y = x + warp * (cloud(small, 90) - 0.5), y + warp * (cloud(small, 90) - 0.5)
    height = np.zeros((small, small), np.float32)
    for count, tall in ((26, 1.0), (90, 0.42)):
        first = np.full((small, small), 1e9, np.float32)
        second = first.copy()
        for px, py in rng.random((count, 2)) * small * 1.2 - small * 0.1:
            d = np.hypot(x - px, y - py)
            second = np.where(d < first, first, np.minimum(second, d))
            first = np.minimum(first, d)
        height += tall * np.minimum(second - first, 40) / 40
    height = soft(height, 2.2)
    dy, dx = np.gradient(height)
    light = np.clip((dx + dy) * 3.2, -1, 1)
    light = np.asarray(Image.fromarray(light).resize((n, n), Image.Resampling.BICUBIC), np.float32)
    fibre = cloud(n, 2.2) - 0.5
    return light * 0.11 + (cloud(n, 420) - 0.5) * 0.08 + fibre * 0.05


def paper(n=2400):
    tone = np.array([246, 245, 242], np.float32) / 255
    rgb = tone * (1 + creased(n))[..., None]
    Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8)).save(OUT / "paper.jpg", quality=84)


def chart(n=1000):
    """An invented coast: height lines, a graticule, soundings and a few hatched shores."""
    land = cloud(n, 330) + 0.45 * cloud(n, 120) + 0.12 * cloud(n, 40)
    ink = np.zeros((n, n), np.float32)
    dy, dx = np.gradient(land)
    slope = np.hypot(dx, dy) + 1e-5
    for i, level in enumerate(np.linspace(land.min(), land.max(), 17)[1:-1]):
        wide = 2.0 if i == 7 else 0.75
        ink = np.maximum(ink, np.clip(wide - np.abs(land - level) / slope, 0, 1) * (0.95 if i == 7 else 0.6))
    shore = np.linspace(land.min(), land.max(), 17)[8]
    hatch = (np.arange(n)[:, None] % 7 < 1.6) & (land < shore) & (land > shore - 0.07)
    ink = np.maximum(ink, hatch * 0.6)
    page = Image.new("L", (n, n))
    pen = ImageDraw.Draw(page)
    for i in range(1, 6):
        at = i * n / 6
        pen.line([(at - 40, 0), (at + 40, n)], fill=150, width=2)
        pen.line([(0, at + 30), (n, at - 30)], fill=150, width=2)
    for x, y in rng.random((60, 2)) * n:
        r = 2 + 2 * rng.random()
        pen.ellipse([x - r, y - r, x + r, y + r], fill=190)
    ink = np.maximum(ink, np.asarray(page, np.float32) / 255)
    worn = np.clip(0.6 + 0.8 * cloud(n, 5), 0, 1)
    yellow, black = np.array([255, 231, 46]) / 255, np.array([26, 24, 18]) / 255
    a = (ink * worn)[..., None]
    rgb = (yellow * (1 - a) + black * a) * (0.97 + 0.06 * cloud(n, 3))[..., None]
    Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8)).save(OUT / "map.jpg", quality=86)


STORY = """The lamp was lit a little after nine and nobody in the room said a word. It had failed on every night that
week and there was no reason to think that this one would be different. The wire glowed red and then white and then it
held. Someone counted the minutes aloud. At forty they stopped counting and went to fetch the others from the yard.
What they had made was small and plain and it would be some years before the street had one on every corner. The notes
kept that evening are short. They give the time and the thickness of the wire and the name of the person who wound it.
The papers did not print that name. It was found much later at the back of a drawer with the drawings and the bills."""


def news(w=1000, h=1400):
    """Two worn columns of a newspaper that never existed."""
    face = pathlib.Path(__file__).parent.parent / "fonts/Gelasio.ttf"
    font, big = ImageFont.truetype(str(face), 31), ImageFont.truetype(str(face), 40)
    page = Image.new("L", (w, h), 255)
    pen = ImageDraw.Draw(page)
    story = STORY.split() * 3
    for left in (30, 520):
        pen.text((left, 20), "A LIGHT THAT HELD", fill=0, font=big)
        y = 84
        while y < h - 30:
            line = []
            while story and pen.textlength(" ".join([*line, story[0]]), font=font) < 440:
                line.append(story.pop(0))
            gap = (440 - sum(pen.textlength(word, font=font) for word in line)) / max(1, len(line) - 1)
            x = left
            for word in line:
                pen.text((x, y), word, fill=0, font=font)
                x += pen.textlength(word, font=font) + gap
            y += 39
    ink = 1 - np.asarray(page, np.float32) / 255
    n = max(w, h)
    worn = np.clip((cloud(n, 7) + 0.7 * cloud(n, 90) - 0.55) * 3, 0, 1)[:h, :w]
    a = (ink * worn)[..., None]
    rgb = 1 - a * (1 - np.array([46, 44, 42]) / 255)
    Image.fromarray((rgb * 255).astype(np.uint8)).save(OUT / "news.jpg", quality=84)


def hatch(n=1600):
    """Slanting lines that swell and wander. Mixed with a photo and hardened, they are thick in its shadows, thin in its lights."""
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    bend = 20 * (cloud(n, 520) - 0.5) + 2.5 * (cloud(n, 60) - 0.5)
    line = 0.5 + 0.5 * np.sin((x * 0.80 + y * 0.60 + bend) * 2 * np.pi / 13)
    a = np.clip(line + 0.25 * (cloud(n, 6) - 0.5), 0, 1)
    Image.fromarray((a * 255).astype(np.uint8)).save(OUT / "hatch.jpg", quality=90)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    paper()
    chart()
    news()
    hatch()
