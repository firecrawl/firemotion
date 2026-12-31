import { afterAll, describe as group, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { check, describe, HOME, render, still, type Settings } from "../src/engine";
import { PRESET_NAMES, TRACED, type Preset } from "../src/presets";

const folder = mkdtempSync(join(tmpdir(), "firemotion-test-"));
afterAll(() => rmSync(folder, { recursive: true }));

const names = PRESET_NAMES;
const flat = names.filter((name) => !TRACED.includes(name));
const hash = async (file: string) => Bun.hash(await Bun.file(file).arrayBuffer());
const message = (work: Promise<unknown>) =>
  work.then(
    () => "no error",
    (error: Error) => error.message,
  );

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
  test("a number ends exactly as it was written", async () => {
    // At rest, a rolled number must equal the same number that never rolled: compare late frames of two lengths.
    for (const value of ["007", "-3.50", "99.9%", "$1,204,000"]) {
      const at = (seconds: number, file: string) =>
        still(
          "big-number",
          { value, seconds, ending: "hold", camera: "still", background: false },
          file,
          seconds - 0.1,
          folder,
        );
      const [a, b] = await Promise.all([at(4, "n4.png"), at(8, "n8.png")]);
      expect(await hash(a.file)).toBe(await hash(b.file));
    }
  }, 30_000);

  test("no preset loses its label, or its place, over someone's footage", async () => {
    const looks = ["bar-chart", "highlight", "annotate", "big-number", "drop", "collage"] as const;
    const found = await Promise.all(
      looks.map((name) => check(name, { background: false, format: "vertical" }, folder)),
    );
    expect(found).toEqual(looks.map(() => []));
  });

  test("a collage works with any photo, wherever its subject is", async () => {
    const image = join(HOME, "assets/sample.png");
    const words = { image, title: "Everything", text: "we learned about\\nbuilding for agents\\nthis year" };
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
    expect(await message(still("collage", { ...page, cutout: "nope.png" }, "no.png", 1, folder))).toMatch(
      /can't read the image/,
    );
    expect(await message(still("collage", { ...words, image: "nope.png" }, "no.png", 1, folder))).toMatch(
      /can't read the image/,
    );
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

  test("a headline's marked words keep their colour until they are struck", async () => {
    const [plain, coloured] = await Promise.all(
      ["underline", "color"].map((mark) => still("headline", { mark }, `${mark}.png`, 2.3, folder)),
    );
    expect(await hash(coloured?.file ?? "")).toBe(await hash(plain?.file ?? "no"));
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
        check("headline", {
          format,
          kicker: "New today",
          sub: "Works with every agent you already use",
          text: "Developers building agents finally understand *everything* happening across their production systems today",
        }),
      ]),
    );
    expect(found.flat()).toEqual([]);
  }, 30_000);
});

group("mistakes get an answer an agent can act on", () => {
  const cases: [string, Preset, Settings, RegExp][] = [
    ["unknown setting", "headline", { titel: "x" }, /titel/],
    ["unknown choice", "headline", { format: "round" }, /format|round/],
    ["number out of range", "headline", { seconds: 900 }, /seconds/],
    ["bad colour", "headline", { accent: "reddish" }, /accent|colou?r/i],
    ["missing picture", "annotate", { image: "nope.png" }, /can't read the image/],
    ["no bars", "bar-chart", { bars: [] }, /bar/i],
    ["value that is not a number", "bar-chart", { bars: [{ label: "A", value: "lots" }] }, /lots/],
    ["far too much text", "headline", { text: "word ".repeat(400) }, /240/],
    [
      "a headline with nothing marked",
      "headline",
      { text: "Nothing stands out here" },
      /asterisks/,
    ],
    [
      "a headline that marks everything",
      "headline",
      { text: "*Every single word is marked*" },
      /mark fewer/,
    ],
    [
      "a headline with too many letters to draw well",
      "headline",
      {
        text: "Extraordinarily complicated infrastructure requirements disappear completely whenever autonomous engineering agents understand *absolutely everything* happening throughout production",
      },
      /too many letters/,
    ],
    ["nested settings", "headline", { text: { a: 1 } }, /text: expected/],
    ["see-through 3D", "pixel-word", { background: false }, /background/],
  ];
  test.concurrent.each(cases)("%s", async (name, preset, settings, expected) => {
    expect(await message(still(preset, settings, `bad-${name}.png`, 1, folder))).toMatch(expected);
  });

  test("a preset has one look: colours and type can't be mixed", async () => {
    for (const name of ["style", "bg", "ink", "font"]) {
      expect(await message(still("headline", { [name]: "paper" }, "mix.png", 1, folder))).toMatch(
        name,
      );
    }
  });

  test("your own content is never mixed with the sample's", async () => {
    const bars = "Ours: 12%; Theirs: 48%";
    const mixed: [Parameters<typeof render>[0], Record<string, unknown>, RegExp][] = [
      ["bar-chart", { bars }, /title still shows the sample/],
      ["big-number", { value: "87%" }, /label still shows the sample/],
      ["big-number", { label: "Of teams" }, /value still shows the sample/],
      ["drop", { object: "mug" }, /text still shows the sample/],
      ["collage", { title: "Who" }, /image, text still shows the sample/],
      ["annotate", { image: join(HOME, "assets/sample.png") }, /x, y, w, h still shows the sample/],
    ];
    for (const [preset, settings, why] of mixed) {
      expect(await message(render(preset, settings, "mixed.mp4", folder))).toMatch(why);
    }
    // The sample's unit must not end up under someone else's title.
    const at = async (note: Record<string, string>, file: string) =>
      hash(
        (await still("bar-chart", { bars, title: "Which is faster?", ...note }, file, 3, folder))
          .file,
      );
    expect(await at({}, "bare.png")).toBe(await at({ note: "" }, "blank.png"));
  });

  test("a see-through video needs a file type that can hold one", async () => {
    expect(await message(render("headline", { background: false }, "a.mp4", folder))).toMatch(
      /\.mov or \.webm/,
    );
    const made = await render("headline", { background: false }, "a.mov", folder);
    const probe = Bun.spawnSync([
      "ffprobe",
      "-v",
      "error",
      "-show_entries",
      "stream=pix_fmt",
      "-of",
      "csv=p=0",
      made.file,
    ]);
    expect(probe.stdout.toString()).toStartWith("yuva");
  }, 20_000);
});
