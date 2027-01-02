import { afterAll, describe as group, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { HOME, still, type Settings } from "../src/engine";
import { render } from "../src/sound";
import type { Preset } from "../src/presets";
import { hash, message } from "./help";

const folder = mkdtempSync(join(tmpdir(), "firemotion-test-"));
afterAll(() => rmSync(folder, { recursive: true }));

group("mistakes get an answer an agent can act on", () => {
  const cases: [string, Preset, Settings, RegExp][] = [
    ["unknown setting", "fold-type", { titel: "x" }, /titel/],
    ["unknown choice", "fold-type", { format: "round" }, /format|round/],
    ["number out of range", "fold-type", { seconds: 900 }, /seconds/],
    ["bad colour", "fold-type", { accent: "reddish" }, /accent|colou?r/i],
    ["missing picture", "annotate", { image: "nope.png" }, /can't read the image/],
    ["a detail without a mark", "annotate", { spots: "star 1 2 3 4 Hi" }, /circle, box, underline/],
    ["a detail off the picture", "annotate", { spots: "box 90 2 30 4 Hi" }, /runs off the picture/],
    ["a detail without a number", "annotate", { spots: "box a 2 3 4 Hi" }, /should be a number/],
    ["no bars", "bar-chart", { bars: [] }, /bar/i],
    ["value that is not a number", "bar-chart", { bars: [{ label: "A", value: "lots" }] }, /lots/],
    ["far too much text", "fold-type", { text: "word ".repeat(400) }, /160/],
    ["only one phrase to fold", "fold-type", { text: "All on one wall" }, /split by \//],
    ["a word too long for a wall", "fold-type", { text: "a / antidisestablishmentarianism" }, /too long/],
    ["nested settings", "fold-type", { text: { a: 1 } }, /text: expected/],
    ["see-through 3D", "pixel-word", { background: false }, /background/],
  ];
  test.concurrent.each(cases)("%s", async (name, preset, settings, expected) => {
    expect(await message(still(preset, settings, `bad-${name}.png`, 1, folder))).toMatch(expected);
  });

  test("a preset has one look: colours and type can't be mixed", async () => {
    for (const name of ["style", "bg", "ink", "font"]) {
      expect(await message(still("fold-type", { [name]: "paper" }, "mix.png", 1, folder))).toMatch(
        name,
      );
    }
  });

  test("your own content is never mixed with the sample's", async () => {
    const bars = "Ours: 12%; Theirs: 48%";
    const mixed: [Parameters<typeof render>[0], Record<string, unknown>, RegExp][] = [
      ["bar-chart", { bars }, /title still shows the sample/],
      ["drop", { object: "mug" }, /text still shows the sample/],
      ["collage", { title: "Who" }, /image, text still shows the sample/],
      ["annotate", { image: join(HOME, "test/chart.png") }, /spots still shows the sample/],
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
    expect(await message(render("fold-type", { background: false }, "a.mp4", folder))).toMatch(
      /\.mov or \.webm/,
    );
    const made = await render("fold-type", { background: false }, "a.mov", folder);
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
