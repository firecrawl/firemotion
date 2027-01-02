import { afterAll, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { check, type Settings } from "../src/engine";
import type { Preset } from "../src/presets";
import { render } from "../src/sound";

const folder = mkdtempSync(join(tmpdir(), "firemotion-type-"));
afterAll(() => rmSync(folder, { recursive: true }));
/** Everything in `fine` comes out clean; everything in `wrong` is refused with a reason an agent can act on. */
async function judge(fine: [Preset, Settings][], wrong: [Preset, Settings, RegExp][]) {
  expect(await Promise.all(fine.map(([name, s]) => check(name, s, folder)))).toEqual(
    fine.map(() => []),
  );
  const why = await Promise.all(
    wrong.map(([name, s]) => message(render(name, s, `no-${name}.mp4`, folder))),
  );
  for (const [i, [, , reason]] of wrong.entries()) expect(why[i]).toMatch(reason);
}
const message = (work: Promise<unknown>) =>
  work.then(
    () => "no error",
    (error: Error) => error.message,
  );

test("cut type and rolling letters take short text and say so otherwise", async () => {
  await judge(
    [
      ["cut-type", { text: "Ask / get it" }],
      [
        "cut-type",
        { text: "One / two or three / four / five six / seven / eight / nine ten", seconds: 9 },
      ],
      [
        "cut-type",
        { text: "Nobody / reads your first draft / the last one you ship", format: "square" },
      ],
      ["rolling-letters", { word: "GOO", format: "vertical" }],
      ["rolling-letters", { word: "WATERMELON", sub: "Back for the whole summer" }],
    ],
    [
      ["cut-type", { text: "Just one phrase" }, /2 to 7/],
      ["cut-type", { text: "Stop / this phrase is much too long to cut" }, /up to 6/],
      ["rolling-letters", { word: "two words" }, /only one word/],
      ["rolling-letters", { word: "HI" }, /3 to 10/],
    ],
  );
});

test("dots, dither and glow take two lines or several in every shape, and refuse what can't be read", async () => {
  const shapes = ["landscape", "vertical", "square"];
  await judge(
    [
      ...shapes.flatMap((format): [Preset, Settings][] => [
        ["dots", { format }],
        ["dither", { format }],
        ["glow", { format }],
      ]),
      ["dots", { text: "One / then *all* of them", seconds: 5 }],
      ["dots", { text: "Café déjà vu / then naïve façades / *çà et là*", seconds: 8 }],
      ["dither", { text: "Wake up / Go", seconds: 4, swarm: "stars", accent: "#2B4BFF" }],
      ["dither", { text: "We love maths / It is late / GO", swarm: "bolts", seconds: 7 }],
      ["glow", { text: "*Hello*", button: "", seconds: 3 }],
      ["glow", { text: "Ask / Wait a second / *Done*", button: "Start your free trial" }],
    ],
    [
      ["dots", { text: "Only one line" }, /at least two lines/],
      ["dots", { seconds: 3 }, /set seconds to \d+/],
      ["dots", { text: `${"word ".repeat(13)} / end` }, /60 is the most/],
      ["dither", { text: "Solo" }, /at least two phrases/],
      ["dither", { text: "Internationalisation / Go", format: "vertical" }, /too long for pixels/],
      ["glow", { text: "a / b / c / d" }, /up to 3/],
      ["glow", { button: "Press this very long button now" }, /24 is the most/],
    ],
  );
});
