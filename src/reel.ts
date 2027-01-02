import {
  existsSync,
  mkdirSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
  utimesSync,
} from "node:fs";
import { homedir } from "node:os";
import { join as at, resolve } from "node:path";
import { z } from "zod";
import {
  BINARY,
  PATHS,
  pickPreset,
  film,
  reason,
  run,
  sets,
  target,
  UserError,
  type Cue,
  type Made,
  type Settings,
} from "./engine";
import { addSound, soundKey, wanted, type Sound } from "./sound";

const Join = z.enum(["whip", "rise", "paper", "zoom", "cut"]);

/** Several shots made into one video. */
export const Plan = z.object({
  format: z.enum(["landscape", "vertical", "square"]).default("landscape"),
  accent: z
    .string()
    .optional()
    .describe("A brand colour for every shot. Leave it out to keep each preset's own"),
  shots: z
    .array(
      z.strictObject({
        preset: z.string().describe("A name from list_presets"),
        settings: z
          .record(z.string(), z.unknown())
          .default({})
          .describe("From describe_preset; `seconds` is how long the shot lasts"),
        join: Join.default("whip").describe(
          "How the camera gets here from the shot before: whip (sideways), rise (up), paper (a torn sheet is pulled over), zoom (through), cut",
        ),
      }),
    )
    .min(2)
    .max(20)
    .describe("In order, 2 to 20 of them"),
});

/** What each move of the camera between two shots sounds like. */
const HEARD: Record<string, string> = {
  whip: "fast sideways camera whip whoosh",
  rise: "airy whoosh rising upwards",
  paper: "large sheet of torn paper pulled across",
  zoom: "deep whoosh rushing forward",
};

type Shot = { preset: ReturnType<typeof pickPreset>; settings: Settings };

const KEPT = at(process.env.XDG_CACHE_HOME ?? at(homedir(), ".cache"), "firemotion/shots");

const WEEK = 7 * 24 * 60 * 60 * 1000;

/** Shots nobody has used for a week are deleted, so they never fill the disk. */
function tidy(): void {
  for (const name of readdirSync(KEPT)) {
    const file = at(KEPT, name);
    // Another join may be tidying too, so the file can be gone already.
    const used = statSync(file, { throwIfNoEntry: false })?.mtimeMs ?? Infinity;
    if (name.endsWith(".mp4") && Date.now() - used > WEEK) {
      rmSync(file, { force: true });
      rmSync(`${file}.json`, { force: true });
    }
  }
}

/** The same shot asked for twice has the same key: its settings, the files they name and the program itself. */
function key({ preset, settings }: Shot, folder: string): string {
  const files = [...PATHS].flatMap((name) => {
    const value = settings[name];
    const path = typeof value === "string" && value !== "" ? resolve(folder, value) : undefined;
    return path !== undefined && existsSync(path) ? [path] : [];
  });
  const stamps = [BINARY, ...files].map((path) => {
    const { mtimeMs, size } = statSync(path);
    return [path, mtimeMs, size];
  });
  return Bun.hash(JSON.stringify([preset, sets(preset, settings, folder), stamps])).toString(36);
}

type Take = { file: string; fresh: boolean; cues: Cue[] };
const Cues = z.array(z.object({ at: z.number(), sound: z.string() }));

async function shoot(shot: Shot, folder: string): Promise<Take> {
  const file = at(KEPT, `${shot.preset}-${key(shot, folder)}.mp4`);
  if (existsSync(file) && existsSync(`${file}.json`)) {
    utimesSync(file, new Date(), new Date());
    return { file, fresh: false, cues: Cues.parse(await Bun.file(`${file}.json`).json()) };
  }
  // Written under another name first, so a stopped render is never mistaken for a finished one.
  const draft = at(KEPT, `${crypto.randomUUID()}.mp4`);
  try {
    const { cues } = await film(shot.preset, shot.settings, draft, folder);
    await Bun.write(`${file}.json`, JSON.stringify(cues));
    renameSync(draft, file);
    return { file, fresh: true, cues };
  } finally {
    rmSync(draft, { force: true });
  }
}

const lines = (values: string[]) => `${values.join("\n")}\n`;

async function assemble(input: unknown, folder: string, args: string[]) {
  const parsed = Plan.safeParse(input);
  if (!parsed.success) {
    const [issue] = parsed.error.issues;
    throw new UserError(
      `${["the list", ...(issue?.path ?? [])].join(" ")}: ${issue?.message ?? "not a list of shots"}`,
    );
  }
  const { format, accent, shots } = parsed.data;
  if (!existsSync(BINARY)) throw new UserError("Firemotion isn't built yet. Run: firemotion setup");
  mkdirSync(KEPT, { recursive: true });
  tidy();
  const list = shots.map(({ preset, settings }, i): Shot => {
    for (const name of ["format", "background", "fps"])
      if (settings[name] !== undefined)
        throw new UserError(`shot ${i + 1}: ${name} can't differ between shots, so leave it out`);
    return {
      preset: pickPreset(preset),
      settings: { ...(accent === undefined ? {} : { accent }), ...settings, format },
    };
  });
  // Two at a time: each already uses the whole graphics chip.
  const made: Take[] = [];
  const faults: string[] = [];
  const queue = [...list.entries()];
  const work = async () => {
    for (let next = queue.shift(); next !== undefined; next = queue.shift()) {
      const [i, shot] = next;
      try {
        made[i] = await shoot(shot, folder);
      } catch (error) {
        if (!(error instanceof UserError)) throw error;
        faults.push(`shot ${i + 1} (${shot.preset}): ${error.message}`);
      }
    }
  };
  await Promise.all([work(), work()]);
  if (faults.length > 0) throw new UserError(faults.toSorted().join("\n"));
  const { out, err, code, cues } = await run("reel", [
    ...args,
    "--set",
    `format=${format}`,
    "--set",
    `clips=${lines(made.map((shot) => shot.file))}`,
    "--set",
    `joins=${lines(shots.slice(1).map((shot) => shot.join))}`,
  ]);
  if (code !== 0) throw new UserError(reason(err, out));
  // Each shot's own moments, moved to where the shot is and dropped once the next one has come in.
  const starts = cues.filter((cue) => cue.sound.startsWith("shot ")).map((cue) => cue.at);
  const heard = made.flatMap((shot, i) => {
    const start = starts[i] ?? 0;
    const move = i === 0 ? undefined : HEARD[shots[i]?.join ?? "cut"];
    const own = shot.cues
      .filter((cue) => cue.sound !== "end" && (move === undefined || cue.at > 0))
      .map((cue) => ({ at: start + cue.at, sound: cue.sound }))
      .filter((cue) => cue.at < (starts[i + 1] ?? Infinity));
    return move === undefined ? own : [{ at: start, sound: move }, ...own];
  });
  return { rendered: made.filter((shot) => shot.fresh).length, cues: heard, format };
}

type Joined = Made & { rendered: number };

async function timed(path: string, work: ReturnType<typeof assemble>) {
  const start = performance.now();
  const { rendered, ...plan } = await work;
  const seconds = Math.round((performance.now() - start) / 10) / 100;
  const made: Joined = { file: path, seconds, warnings: [], rendered };
  return { made, plan };
}

/** One video. `rendered` is how many shots had to be made; the rest were kept from before. */
export async function join(
  shots: unknown,
  file: string,
  folder = process.cwd(),
  sound: Sound = {},
): Promise<Joined> {
  if (wanted(sound)) soundKey();
  const path = target(file, folder, [".mp4", ".mov"]);
  const { made, plan } = await timed(path, assemble(shots, folder, ["-o", path, "--no-verify"]));
  return wanted(sound) ? addSound(made, { ...plan, fps: "30", music: sound.music }) : made;
}

export async function joinSheet(
  plan: unknown,
  file: string,
  frames: number,
  folder = process.cwd(),
): Promise<Joined> {
  const path = target(file, folder, [".png"]);
  const { made } = await timed(
    path,
    assemble(plan, folder, ["--strip", path, "--frames", String(frames), "--cols", "4"]),
  );
  return made;
}
