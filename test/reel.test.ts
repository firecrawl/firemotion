import { afterAll, describe as group, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as at } from "node:path";
import { join } from "../src/reel";

const folder = mkdtempSync(at(tmpdir(), "firemotion-reel-"));
afterAll(() => rmSync(folder, { recursive: true }));

const message = (work: Promise<unknown>) =>
  work.then(
    () => "no error",
    (error: Error) => error.message,
  );
// Text nobody has asked for before, so the first render can't come from the kept shots.
const word = crypto.randomUUID().slice(0, 6);
const drop = (text: string) => ({
  preset: "drop",
  settings: { text, object: "clock", seconds: 2 },
});
const fold = (text: string, how: string) => ({
  preset: "fold-type",
  settings: { text, seconds: 2 },
  join: how,
});
const probe = (file: string, entries: string) =>
  Bun.spawnSync(["ffprobe", "-v", "error", "-show_entries", entries, "-of", "csv=p=0", file])
    .stdout.toString()
    .trim();
const pixel = (file: string, second: number, crop: string) => {
  const input = ["-v", "error", "-ss", String(second), "-i", file];
  const filter = ["-vf", `crop=${crop},scale=1:1`, "-frames:v", "1", "-f", "rawvideo"];
  return Bun.spawnSync(["ffmpeg", ...input, ...filter, "-pix_fmt", "rgb24", "-"]).stdout;
};

group("joined shots", () => {
  test("become one video, and only a changed shot is made again", async () => {
    const shots = [drop(`One *${word}*`), fold(`Two / *${word}*`, "whip")];
    const first = await join({ format: "vertical", shots }, "a.mp4", folder);
    expect(first.rendered).toBe(2);
    expect(probe(first.file, "stream=width,height")).toBe("1080,1920");
    // Two seconds each, less the 0.56 they share.
    expect(Number(probe(first.file, "format=duration"))).toBeCloseTo(3.44, 1);
    expect((await join({ format: "vertical", shots }, "b.mp4", folder)).rendered).toBe(0);
    const changed = [shots[0], fold(`Three / *${word}*`, "whip")];
    expect((await join({ format: "vertical", shots: changed }, "c.mp4", folder)).rendered).toBe(1);
  }, 60_000);

  test.each(["whip", "rise", "paper", "zoom", "cut"])(
    "%s starts on the first shot and ends on the second",
    async (how) => {
      const shots = [drop("Teal *first*"), fold("Orange / *second*", how)];
      const { file } = await join({ shots }, `${how}.mp4`, folder);
      const green = (second: number) => pixel(file, second, "200:60:40:20")[1] ?? 0;
      expect(green(1)).toBeGreaterThan(120);
      expect(green(2.6)).toBeLessThan(95);
    },
    60_000,
  );

  test("say which shot is wrong, all at once", async () => {
    const shots = [fold("one wall", "cut"), drop("fine *here*"), { preset: "nope" }];
    expect(await message(join({ shots: [shots[0], shots[1]] }, "x.mp4", folder))).toContain(
      "shot 1 (fold-type): text needs at least two phrases",
    );
    expect(await message(join({ shots }, "x.mp4", folder))).toContain("bar-chart");
    expect(await message(join({ shots: [drop("a *b*")] }, "x.mp4", folder))).toContain("shots");
    const odd = { ...drop("a *b*"), settings: { text: "a *b*", format: "square" } };
    expect(await message(join({ shots: [odd, odd] }, "x.mp4", folder))).toContain(
      "shot 1: format can't differ",
    );
    expect(
      await message(
        join({ shots: [drop("a *b*"), { ...drop("a *b*"), join: "spin" }] }, "x.mp4", folder),
      ),
    ).toContain("shots 1 join");
  }, 60_000);
});
