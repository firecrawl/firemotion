import { existsSync, mkdtempSync, renameSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, extname, join } from "node:path";
import { z } from "zod";
import { clear, film, reason, run, UserError, type Cue, type Made, type Settings } from "./engine";
import { MUSIC, type Preset } from "./presets";

const API = "https://api.sonilo.com/v1";
const MOST = 30;
/** Moments closer than this become one sound. */
const APART = 0.2;
const PATIENCE = 5 * 60 * 1000;

export type Sound = { sound?: boolean | undefined; music?: string | undefined };
export const wanted = ({ sound, music }: Sound) => sound === true || music !== undefined;

/** Checked before the video is made, so a missing key never costs a render. */
export function soundKey(): string {
  const key = process.env.SONILO_API_KEY ?? "";
  if (key !== "") return key;
  throw new UserError(
    "Sound needs a Sonilo key. Put it in SONILO_API_KEY, or leave sound out. Keys: https://platform.sonilo.com",
  );
}

const ms = (value: number) => Math.round(value * 1000) / 1000;

/** What can be heard when, with no gaps, as Sonilo asks for it. */
export function segments(cues: Cue[], seconds: number) {
  const kept: Cue[] = [];
  for (const cue of cues.toSorted((a, b) => a.at - b.at)) {
    const last = kept.at(-1);
    if (cue.at > seconds - APART) continue;
    if (last !== undefined && cue.at - last.at < APART) last.sound = `${last.sound}, ${cue.sound}`;
    else kept.push({ ...cue });
  }
  const [first] = kept;
  if (first === undefined || first.at > 0) kept.unshift({ at: 0, sound: "near silence" });
  // The last sound rings out, then the music has the end to itself.
  const ring = (kept.at(-1)?.at ?? 0) + 1;
  if (seconds - ring > APART && kept.length < MOST) kept.push({ at: ring, sound: "near silence" });
  while (kept.length > MOST) {
    const gaps = kept.slice(1).map((cue, i) => cue.at - (kept[i]?.at ?? 0));
    kept.splice(gaps.indexOf(Math.min(...gaps)) + 1, 1);
  }
  return kept.map((cue, i) => ({
    start: i === 0 ? 0 : ms(cue.at),
    end: ms(kept[i + 1]?.at ?? seconds),
    prompt: cue.sound.slice(0, 200),
  }));
}

const Task = z.object({
  task_id: z.string().optional(),
  status: z.string().optional(),
  output_url: z.string().nullish(),
  error: z.unknown().optional(),
});

async function ask(path: string, key: string, body?: FormData) {
  const reply = await fetch(`${API}/${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: { Authorization: `Bearer ${key}`, "User-Agent": "firemotion" },
    ...(body === undefined ? {} : { body }),
    signal: AbortSignal.timeout(120_000),
  });
  if (reply.status === 401 || reply.status === 403)
    throw new UserError("Sonilo didn't accept the key");
  if (reply.status === 402) throw new UserError("the Sonilo account has no balance left");
  if (!reply.ok)
    throw new UserError(`Sonilo said ${reply.status}: ${(await reply.text()).slice(0, 200)}`);
  return Task.parse(await reply.json());
}

async function compose(body: FormData, key: string): Promise<ArrayBuffer> {
  const { task_id: id } = await ask("video-to-sound", key, body);
  if (id === undefined) throw new UserError("Sonilo didn't start the job");
  const until = Date.now() + PATIENCE;
  for (;;) {
    const task = await ask(`tasks/${id}`, key);
    if (task.status === "succeeded" && typeof task.output_url === "string") {
      const file = await fetch(task.output_url, { signal: AbortSignal.timeout(120_000) });
      if (!file.ok) throw new UserError("the finished sound could not be downloaded");
      return file.arrayBuffer();
    }
    if (task.status !== "processing")
      throw new UserError(`Sonilo could not do it: ${JSON.stringify(task.error ?? task.status)}`);
    if (Date.now() > until) throw new UserError("Sonilo took longer than five minutes");
    await Bun.sleep(1500);
  }
}

type Score = { cues: Cue[]; format: string; fps: string; music?: string | undefined };

/** Has Sonilo score `silent`, a finished video, and puts the sound in it. Only a small copy is uploaded. */
async function score(silent: string, plan: Score): Promise<void> {
  const key = soundKey();
  const scratch = mkdtempSync(join(tmpdir(), "firemotion-sound-"));
  // Beside the video, so swapping them is one step and a failure leaves the silent one whole.
  const loud = join(dirname(silent), `.${crypto.randomUUID()}${extname(silent)}`);
  const pass = async (out: string, args: string[]) => {
    const clip = ["--set", `clips=${silent}`, "--set", `format=${plan.format}`];
    const all = ["-o", out, "--no-verify", ...clip, "--set", `fps=${plan.fps}`, ...args];
    const done = await run("reel", all);
    if (done.code !== 0) throw new UserError(reason(done.err, done.out));
    return done.cues;
  };
  try {
    const small = join(scratch, "small.mp4");
    const seconds = (await pass(small, ["--layout-size"])).find((cue) => cue.sound === "end")?.at;
    if (seconds === undefined || !existsSync(small)) throw new Error("no copy was made for Sonilo");
    const body = new FormData();
    body.append("video", Bun.file(small), "video.mp4");
    body.append("segments", JSON.stringify(segments(plan.cues, seconds)));
    if (plan.music !== undefined && plan.music !== "") body.append("music_prompt", plan.music);
    const wav = join(scratch, "sound.wav");
    await Bun.write(wav, await compose(body, key));
    await pass(loud, ["--set", `sound=${wav}`]);
    renameSync(loud, silent);
  } finally {
    rmSync(loud, { force: true });
    rmSync(scratch, { recursive: true, force: true });
  }
}

/** Adds sound to a finished video, or says why it stayed silent: the picture is worth keeping either way. */
export async function addSound<Video extends Made>(made: Video, plan: Score): Promise<Video> {
  const start = performance.now();
  try {
    await score(made.file, plan);
  } catch (error) {
    const why = error instanceof Error ? error.message : String(error);
    return { ...made, warnings: [...made.warnings, `saved without sound: ${why}`] };
  }
  const took = (performance.now() - start) / 1000;
  return { ...made, seconds: Math.round((made.seconds + took) * 100) / 100 };
}

export async function render(
  preset: Preset,
  settings: Settings,
  file: string,
  folder = process.cwd(),
  sound: Sound = {},
): Promise<Made> {
  if (wanted(sound)) {
    if (clear(settings))
      throw new UserError("A see-through video can't have sound: add it after laying it over");
    soundKey();
  }
  const { made, cues } = await film(preset, settings, file, folder);
  if (!wanted(sound)) return made;
  const { format = "landscape", fps = "30" } = settings;
  return addSound(made, {
    cues,
    format: String(format),
    fps: String(fps),
    music: sound.music ?? MUSIC[preset],
  });
}
