import { afterAll, beforeAll, describe as group, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { check, describe, HOME, render, still, type Settings } from "../src/engine";
import { PRESET_NAMES, type Preset } from "../src/presets";

const folder = mkdtempSync(join(tmpdir(), "firemotion-test-"));
afterAll(() => rmSync(folder, { recursive: true }));

const names = PRESET_NAMES;
const flat = names.filter((name) => !name.endsWith("-3d"));
const hash = async (file: string) => Bun.hash(await Bun.file(file).arrayBuffer());
const message = (work: Promise<unknown>) =>
  work.then(
    () => "no error",
    (error: Error) => error.message,
  );

const wave = async (frame: number) =>
  (await still("dot-wave", { seconds: 4, fps: "60" }, `w${frame}.png`, frame / 60, folder)).file;
const likeness = (a: string, b: string) => {
  const out = Bun.spawnSync([
    "ffmpeg",
    "-i",
    a,
    "-i",
    b,
    "-lavfi",
    "psnr",
    "-f",
    "null",
    "-",
  ]).stderr.toString();
  return Number(/average:([\d.]+)/.exec(out)?.[1]);
};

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
    "%s is readable in every shape and style",
    async (name) => {
      const looks = ["landscape", "vertical", "square"].flatMap((format) =>
        ["paper", "dark", "light"].map((style) => ({ format, style })),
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
      const fast: Settings = name.endsWith("-3d") ? { quality: "draft" } : {};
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
  // The promise is about a second on an M5 Pro. The limit leaves room for slower or busier Macs.
  test.each(flat)(
    "%s renders in seconds, not minutes",
    async (name) => {
      const made = await render(name, {}, `${name}.mp4`, folder);
      expect(made.seconds).toBeLessThan(5);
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

  test("dot-wave starts again without a jump", async () => {
    const [first, last, middle, next] = await Promise.all([
      wave(0),
      wave(239),
      wave(120),
      wave(121),
    ]);
    // Going from the last frame to the first must be no bigger a step than any other.
    expect(likeness(last, first)).toBeGreaterThan(likeness(middle, next) - 1);
  });

  test("a long command wraps in vertical instead of being refused", async () => {
    const code =
      "$ firemotion render bar-chart --set title=Planets --set style=paper --set seconds=4";
    const made = await render("code-card", { code, format: "vertical" }, "wrapped.mp4", folder);
    expect(made.warnings).toEqual([]);
  });

  test("bars are drawn with the camera still too", async () => {
    const [before, after] = await Promise.all([barColour(0), barColour(5)]);
    expect((after[1] ?? 0) - (before[1] ?? 0)).toBeGreaterThan(100);
  });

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
          text: "A much longer headline than anyone should write, with a *phrase set apart* near its end",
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
    ["nested settings", "headline", { text: { a: 1 } }, /text: expected/],
    ["see-through 3D", "logo-3d", { background: false }, /background/],
  ];
  test.concurrent.each(cases)("%s", async (name, preset, settings, expected) => {
    expect(await message(still(preset, settings, `bad-${name}.png`, 1, folder))).toMatch(expected);
  });

  test("a video that is hard to read is refused", async () => {
    const hidden = { ink: "#141010", bg: "#0C0A0A" };
    expect(await message(render("bar-chart", hidden, "refused.mp4", folder))).toMatch(
      /Not good enough/,
    );
    expect(await Bun.file(join(folder, "refused.mp4")).exists()).toBe(false);
  });

  test("your own content is never mixed with the sample's", async () => {
    const bars = "Ours: 12%; Theirs: 48%";
    const mixed: [Parameters<typeof render>[0], Record<string, unknown>, RegExp][] = [
      ["bar-chart", { bars }, /title still shows the sample/],
      ["big-number", { value: "87%" }, /label still shows the sample/],
      ["big-number", { label: "Of teams" }, /value still shows the sample/],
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

group("MCP", () => {
  const client = new Client({ name: "test", version: "1.0.0" });
  beforeAll(() =>
    client.connect(
      new StdioClientTransport({
        command: "bun",
        args: [join(HOME, "src/cli.ts"), "mcp"],
        cwd: folder,
      }),
    ),
  );
  afterAll(() => client.close());

  test("lists its tools", async () => {
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name)).toEqual([
      "list_presets",
      "describe_preset",
      "render_still",
      "render_sheet",
      "render_video",
    ]);
  });

  test("returns a picture, saves a video and explains a mistake", async () => {
    const file = join(folder, "mcp.mp4");
    const [picture, video, mistake] = await Promise.all([
      client.callTool({
        name: "render_still",
        arguments: { preset: "headline", settings: { text: "Hi *there*" } },
      }),
      client.callTool({
        name: "render_video",
        arguments: { preset: "bar-chart", settings: { format: "vertical" }, file },
      }),
      client.callTool({ name: "render_still", arguments: { preset: "nope" } }),
    ]);
    expect(picture.content).toMatchObject([
      { type: "image", mimeType: "image/png" },
      { type: "text" },
    ]);
    expect(video.isError).toBeFalsy();
    expect(Bun.file(file).size).toBeGreaterThan(10_000);
    expect(mistake).toMatchObject({ isError: true });
    expect(JSON.stringify(mistake.content)).toContain("bar-chart");
  }, 20_000);
});
