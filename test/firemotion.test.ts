import { afterAll, describe as group, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { check, describe, HOME, still, type Settings } from "../src/engine";
import { render } from "../src/sound";
import { PRESET_NAMES, TRACED } from "../src/presets";
import { hash, message } from "./help";

const folder = mkdtempSync(join(tmpdir(), "firemotion-test-"));
afterAll(() => rmSync(folder, { recursive: true }));

const names = PRESET_NAMES;
const flat = names.filter((name) => !TRACED.includes(name));

const green = (px: Uint8Array) => (px[1] ?? 0) - (px[0] ?? 0);
// Pixel in the middle of the winning bar, against the same spot before the bar has grown.
const barColour = async (at: number) => {
  const made = await still(
    "bar-chart",
    { camera: "still", accent: "#00FF00" },
    `bar-${at}.png`,
    at,
    folder,
  );
  const crop = ["-vf", "crop=4:4:1690:930,scale=1:1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"];
  return Bun.spawnSync(["ffmpeg", "-v", "error", "-i", made.file, ...crop]).stdout;
};

group("every preset", () => {
  test.concurrent.each(names)("%s explains all its settings", async (name) => {
    const settings = await describe(name);
    expect(settings.map((s) => s.name)).toContain("format");
    expect(settings.filter((s) => s.help.length < 10)).toEqual([]);
  });

  test.each(flat)(
    "%s is readable in every shape and brand colour",
    async (name) => {
      const looks = ["landscape", "vertical", "square"].flatMap((format) =>
        [undefined, "#FF5C1A", "#0B1B6B", "#FFFFFF", "#111111"].map((accent) => ({
          format,
          ...(accent === undefined ? {} : { accent }),
        })),
      );
      const found = await Promise.all(
        looks.map(async (look) => ({ ...look, warnings: await check(name, look) })),
      );
      expect(found.filter((f) => f.warnings.length > 0)).toEqual([]);
    },
    30_000,
  );

  test.each(names)(
    "%s draws the same frame twice, and a different one for another shape",
    async (name) => {
      const fast: Settings = TRACED.includes(name) ? { quality: "draft" } : {};
      const [a, b, c] = [`${name}-a.png`, `${name}-b.png`, `${name}-c.png`];
      await Promise.all([
        still(name, fast, a, 1, folder),
        still(name, fast, b, 1, folder),
        still(name, { ...fast, format: "vertical" }, c, 1, folder),
      ]);
      expect(await hash(join(folder, a))).toBe(await hash(join(folder, b)));
      expect(await hash(join(folder, a))).not.toBe(await hash(join(folder, c)));
    },
    60_000,
  );
});

group("speed", () => {
  // The slowest takes about 5 seconds on an M5 Pro. The limit leaves room for slower or busier Macs.
  test.each(flat)(
    "%s renders in seconds, not minutes",
    async (name) => {
      for (const format of ["landscape", "vertical"]) {
        const made = await render(name, { format }, `${name}-${format}.mp4`, folder);
        expect(made.seconds).toBeLessThan(10);
      }
    },
    60_000,
  );
});

group("content", () => {
  test("the camera over a highlighted page never lurches back", async () => {
    // A lurch is a frame unlike both its neighbours, whose neighbours are alike: compare each frame with the last two.
    const { file } = await render("highlight", {}, "glide.mp4", folder);
    const size = 160 * 90;
    const filter = ["-vf", "scale=160:90,format=gray", "-f", "rawvideo", "-"];
    const raw = Bun.spawnSync(["ffmpeg", "-v", "error", "-i", file, ...filter]).stdout;
    const apart = (a: number, b: number) => {
      let sum = 0;
      for (let i = 0; i < size; i++)
        sum += Math.abs((raw[a * size + i] ?? 0) - (raw[b * size + i] ?? 0));
      return sum / size;
    };
    const steps = Array.from({ length: raw.length / size - 1 }, (_, i) => apart(i, i + 1));
    const spikes = steps.filter((step, i) => {
      const near = [steps[i - 2], steps[i - 1], steps[i + 1], steps[i + 2]].map((n) => n ?? step);
      return i > 60 && step > 1.25 * Math.max(...near.slice(1, 3)) + 0.3;
    });
    expect(spikes).toEqual([]);
  }, 30_000);

  test("no preset loses its label, or its place, over someone's footage", async () => {
    const looks = ["bar-chart", "highlight", "annotate", "cut-type", "drop", "collage"] as const;
    const found = await Promise.all(
      looks.map((name) => check(name, { background: false, format: "vertical" }, folder)),
    );
    expect(found).toEqual(looks.map(() => []));
  });

  test("a collage works with any photo, wherever its subject is", async () => {
    const image = join(HOME, "test/chart.png");
    const words = {
      image,
      title: "Everything",
      text: "we learned about\\nbuilding for agents\\nthis year",
    };
    const looks = ["landscape", "vertical", "square"].flatMap((format) =>
      [0, 100].map((at) => ({ ...words, format, x: at, y: at })),
    );
    expect(await Promise.all(looks.map((s) => check("collage", s, folder)))).toEqual(
      looks.map(() => []),
    );
    const page = { ...words, next: "What agents\\nreally *need*", cutout: image };
    const pages = ["landscape", "vertical", "square"].map((format) => ({ ...page, format }));
    expect(await Promise.all(pages.map((s) => check("collage", s, folder)))).toEqual(
      pages.map(() => []),
    );
    expect(
      await message(still("collage", { ...page, cutout: "nope.png" }, "no.png", 1, folder)),
    ).toMatch(/can't read the image/);
    expect(
      await message(still("collage", { ...words, image: "nope.png" }, "no.png", 1, folder)),
    ).toMatch(/can't read the image/);
  });

  test("each thing that falls is a drawing of its own, under any length of text", async () => {
    const texts = ["Oops", "*Production* is down again and nobody knows why it broke"];
    const looks = ["clock", "mug", "bulb"].flatMap((object) =>
      texts.map((text) => ({ object, text, format: "square" })),
    );
    expect(await Promise.all(looks.map((s) => check("drop", s, folder)))).toEqual(
      looks.map(() => []),
    );
    const shots = await Promise.all(
      looks.map((s, i) => still("drop", s, `drop-${i}.png`, 4, folder)),
    );
    expect(new Set(await Promise.all(shots.map((s) => hash(s.file)))).size).toBe(looks.length);
  }, 30_000);

  test("folded words of any length stay in the picture", async () => {
    const texts = ["Hi / *there*", "I / am / so / *very* / glad / that / you / came"];
    const looks = ["landscape", "vertical", "square"];
    const words = looks.flatMap((format) => texts.map((text) => ({ text, format })));
    const found = await Promise.all(words.map((s) => check("fold-type", s, folder)));
    expect(found.flat()).toEqual([]);
  }, 30_000);

  test("details anywhere in a picture of any shape are marked and named", async () => {
    const image = join(HOME, "test/chart.png");
    const spots =
      "circle 0 0 8 8 Top corner; underline 40 45 20 10 The middle of it all; arrow 92 92 8 8 The far corner; box 0 90 30 10 Along the bottom";
    const looks = ["landscape", "vertical", "square"].flatMap((format) => [
      { format },
      { format, image, spots, seconds: 9 },
    ]);
    expect(await Promise.all(looks.map((s) => check("annotate", s, folder)))).toEqual(
      looks.map(() => []),
    );
  });

  test("bars are drawn with the camera still too", async () => {
    const [before, after] = await Promise.all([barColour(0), barColour(5)]);
    expect(green(after) - green(before)).toBeGreaterThan(80);
  });

  test("a pixel word is in view and lit, whatever its length", async () => {
    // Green cubes are the last letter: some must show, and none may touch the frame's sides.
    const looks = ["landscape", "vertical"].flatMap((format) =>
      ["1", "SHIPPED1"].map((word) => ({ format, word })),
    );
    for (const { format, word } of looks) {
      const settings = { format, word, shape: "block", accent: "#00FF00", quality: "draft" };
      const made = await still("pixel-word", settings, `${word}-${format}.png`, 4.8, folder);
      const scale = ["-vf", "scale=100:100", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"];
      const px = Bun.spawnSync(["ffmpeg", "-v", "error", "-i", made.file, ...scale]).stdout;
      const lit = Array.from({ length: 10_000 }, (_, i) => i).filter(
        (i) => (px[i * 3 + 1] ?? 0) > 90 && (px[i * 3 + 1] ?? 0) > 1.3 * (px[i * 3 + 2] ?? 0),
      );
      expect(lit.length).toBeGreaterThan(8);
      if (word.length > 1) expect(lit.filter((i) => i % 100 > 97)).toEqual([]);
    }
  }, 30_000);

  test("the largest allowed content still fits", async () => {
    const bars = Array.from({ length: 8 }, (_, i) => ({
      label: `Category ${i + 1}`,
      value: `${i * 1000 + 5}.5%`,
    }));
    const found = await Promise.all(
      ["landscape", "vertical", "square"].flatMap((format) => [
        check("bar-chart", { title: "Every bar at once", format, bars }),
        check("pixel-word", { format, word: "WWWWWWWW" }),
        check("fold-type", {
          format,
          text: "Developers building / agents finally / understand / *everything* / happening across / their systems / today",
        }),
      ]),
    );
    expect(found.flat()).toEqual([]);
  }, 30_000);
});
