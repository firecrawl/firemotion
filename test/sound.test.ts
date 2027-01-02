import { afterAll, afterEach, beforeEach, expect, setDefaultTimeout, test } from "bun:test";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { z } from "zod";
import { join as joinShots } from "../src/reel";
import { render, segments } from "../src/sound";

setDefaultTimeout(60_000);
const folder = mkdtempSync(join(tmpdir(), "firemotion-sound-test-"));
const real = globalThis.fetch;
const key = process.env.SONILO_API_KEY;
afterAll(() => rmSync(folder, { recursive: true, force: true }));
beforeEach(() => {
  process.env.SONILO_API_KEY = "test";
});
afterEach(() => {
  globalThis.fetch = real;
  if (key === undefined) delete process.env.SONILO_API_KEY;
  else process.env.SONILO_API_KEY = key;
});

/** Two seconds of a plain tone. */
function wav(): Uint8Array<ArrayBuffer> {
  const n = 48_000 * 2;
  const view = new DataView(new ArrayBuffer(44 + n * 2));
  const word = (at: number, text: string) =>
    new TextEncoder().encode(text).forEach((byte, i) => view.setUint8(at + i, byte));
  word(0, "RIFF");
  view.setUint32(4, 36 + n * 2, true);
  word(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, 48_000, true);
  view.setUint32(28, 96_000, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  word(36, "data");
  view.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) view.setInt16(44 + i * 2, 8000 * Math.sin(i / 17), true);
  return new Uint8Array(view.buffer);
}

const Sent = z.array(z.object({ start: z.number(), end: z.number(), prompt: z.string() }));
type Asked = { segments: z.infer<typeof Sent>; music: unknown; bytes: number };

/** Stands in for Sonilo and remembers what it was sent. */
function sonilo(status = 202): Asked[] {
  const asked: Asked[] = [];
  const fake = async (url: string | URL | Request, init?: RequestInit) => {
    const at = url instanceof Request ? url.url : url.toString();
    if (at.endsWith("/video-to-sound")) {
      if (status !== 202) return new Response("no", { status });
      const { body } = init ?? {};
      if (!(body instanceof FormData)) throw new Error("expected a form");
      const video = body.get("video");
      asked.push({
        segments: Sent.parse(JSON.parse(z.string().parse(body.get("segments")))),
        music: body.get("music_prompt"),
        bytes: video instanceof Blob ? video.size : 0,
      });
      return Response.json({ task_id: "1", status: "processing" }, { status });
    }
    if (at.includes("/tasks/"))
      return Response.json({ status: "succeeded", output_url: "https://files.test/a.wav" });
    return new Response(wav());
  };
  globalThis.fetch = Object.assign(fake, { preconnect: real.preconnect });
  return asked;
}

async function audio(file: string): Promise<string> {
  const probe = Bun.spawn(
    ["ffprobe", "-v", "error", "-show_entries", "stream=codec_type", "-of", "csv=p=0", file],
    { stdout: "pipe" },
  );
  return (await new Response(probe.stdout).text()).trim().split("\n").toSorted().join(" ");
}

const no = (work: Promise<unknown>) =>
  work.then(
    () => "",
    (error: unknown) => (error instanceof Error ? error.message : ""),
  );

test("moments become one unbroken list", () => {
  const made = segments(
    [
      { at: 1.1, sound: "b" },
      { at: 0.7, sound: "a" },
      { at: 1.2, sound: "c" },
      { at: 4.45, sound: "too late" },
    ],
    4.5,
  );
  expect(made).toEqual([
    { start: 0, end: 0.7, prompt: "near silence" },
    { start: 0.7, end: 1.1, prompt: "a" },
    { start: 1.1, end: 2.1, prompt: "b, c" },
    { start: 2.1, end: 4.5, prompt: "near silence" },
  ]);
  const many = segments(
    Array.from({ length: 80 }, (_, i) => ({ at: i / 2, sound: "x".repeat(300) })),
    40,
  );
  expect(many.length).toBe(30);
  expect(many.every((part, i) => i === 0 || part.start === many[i - 1]?.end)).toBe(true);
  expect(many.at(-1)?.end).toBe(40);
  expect(many[0]?.prompt.length).toBe(200);
});

test("a video gets sound on the moment the clock lands", async () => {
  const asked = sonilo();
  const made = await render("drop", {}, "a.mp4", folder, { music: "slow piano" });
  expect(made.warnings).toEqual([]);
  expect(asked[0]?.segments.some((part) => part.start === 0.72)).toBe(true);
  expect(asked[0]?.segments.at(-1)?.end).toBe(4.5);
  expect(asked[0]?.music).toBe("slow piano");
  // A copy a quarter of the size goes out, not the video itself.
  expect(asked[0]?.bytes).toBeLessThan(Bun.file(made.file).size / 2);
  expect(await audio(made.file)).toBe("audio video");
});

test("joined shots keep their moments, also when the shots were kept from before", async () => {
  const asked = sonilo();
  const text = `Late ${crypto.randomUUID().slice(0, 4)}`;
  const shots = [
    { preset: "drop", settings: { text, object: "clock" } },
    { preset: "drop", join: "whip", settings: { text, object: "mug" } },
  ];
  await joinShots({ shots }, "b.mp4", folder, { sound: true });
  const again = await joinShots({ shots }, "b.mp4", folder, { sound: true });
  expect(again.rendered).toBe(0);
  expect(asked[1]?.segments).toEqual(asked[0]?.segments ?? []);
  expect(asked[0]?.segments.map((part) => part.prompt).join()).toMatch(/clock.*whoosh.*mug/);
  expect(await audio(again.file)).toBe("audio video");
});

test("without sound the picture is kept and the reason given", async () => {
  sonilo(402);
  const made = await render("drop", {}, "c.mp4", folder, { sound: true });
  expect(made.warnings.join()).toContain("no balance");
  expect(await audio(made.file)).toBe("video");
  expect(readdirSync(folder).filter((name) => name.startsWith("."))).toEqual([]);
});

test("sound is refused before rendering when it can't work", async () => {
  expect(
    await no(render("drop", { background: false }, "d.mov", folder, { sound: true })),
  ).toContain("see-through");
  process.env.SONILO_API_KEY = "";
  expect(await no(render("drop", {}, "d.mp4", folder, { sound: true }))).toContain(
    "SONILO_API_KEY",
  );
});
