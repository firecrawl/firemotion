import { existsSync, mkdirSync, realpathSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { z } from "zod";
import { isPreset, PRESETS, type Preset } from "./presets";

/** Beside the program in a download, where the source is packed inside it; otherwise the repo. */
const PACKED = import.meta.dir.startsWith("/$bunfs");
export const HOME = PACKED
  ? dirname(realpathSync(process.execPath))
  : resolve(import.meta.dir, "..");
export const BINARY = join(HOME, "engine/bloodshot/target/firemotion");
/** Settings that name a file, so relative paths mean the caller's folder. */
export const PATHS = new Set(["image", "cutout", "svg"]);

export type Settings = Record<string, unknown>;
const Params = z.object({
  params: z.array(
    z.object({
      name: z.string(),
      type: z.string(),
      default: z.unknown(),
      help: z.string(),
      choices: z.array(z.string()).optional(),
      min: z.number().nullable(),
      max: z.number().nullable(),
    }),
  ),
});
const Lint = z.object({ frames: z.number(), findings: z.record(z.string(), z.number()) });
/** Something that happens in a video, seconds in, and what it would sound like. */
export type Cue = { at: number; sound: string };
export type Made = { file: string; seconds: number; warnings: string[] };

/** A mistake the caller can fix. Shown without a stack trace. */
export class UserError extends Error {}

const Plain = z.union([z.string(), z.number(), z.boolean()]);
const Row = z.union([
  z.object({ label: Plain, value: Plain }).transform((row) => `${row.label}: ${row.value}`),
  Plain,
]);

/** The engine takes text, so lists become lines. [{label, value}] is accepted for charts. */
function asText(name: string, value: unknown, folder: string): string {
  const rows = z.array(Row).safeParse(value);
  if (rows.success) return `${rows.data.join("\n")}\n`;
  const plain = Plain.safeParse(value);
  if (!plain.success) throw new UserError(`${name}: expected text, a number, true/false or a list`);
  const text = String(plain.data);
  return PATHS.has(name) && text !== "" ? resolve(folder, text) : text;
}

/** Whether an on/off setting, on by default, was turned off. */
const isOff = (value: unknown) => value === false || value === "false";

export async function run(preset: Preset | "reel", args: string[]) {
  if (!existsSync(BINARY)) {
    throw new UserError("Firemotion isn't built yet. Run: firemotion setup");
  }
  const child = Bun.spawn([BINARY, preset, ...args], {
    cwd: HOME,
    env: { ...process.env, FIREMOTION_HOME: HOME },
    stdout: "pipe",
    stderr: "pipe",
  });
  const [out, said, code] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ]);
  // Films tell on stderr when things happen; the rest of it is for people.
  const told = said.split("\n").map((line) => line.split("\t"));
  const cues = told.flatMap(([word, at, sound]): Cue[] =>
    word === "cue" && sound !== undefined ? [{ at: Number(at), sound }] : [],
  );
  const err = told.flatMap((parts) => (parts[0] === "cue" ? [] : [parts.join("\t")])).join("\n");
  return { out, err, code, cues };
}

/** The engine's own words for what went wrong, without its prefix. */
export function reason(err: string, out: string): string {
  const text = err.trim() || out.trim() || "the engine stopped without saying why";
  return text.replace(/^(firemotion|bloodshot) error(?: \[[^\]]*\])?: /, "");
}

export function pickPreset(name: string): Preset {
  if (isPreset(name)) return name;
  throw new UserError(`No preset called "${name}". There are: ${Object.keys(PRESETS).join(", ")}`);
}

/** Every setting of a preset. */
export async function describe(preset: Preset) {
  const { out, err, code } = await run(preset, ["--params", "--json"]);
  if (code !== 0) throw new UserError(reason(err, out));
  const { params } = Params.parse(JSON.parse(out));
  return params.map((p) => ({
    name: p.name,
    type: p.type,
    default: p.default,
    help: p.help,
    ...(p.choices === undefined || p.choices.length === 0 ? {} : { choices: p.choices }),
    ...(p.min === null ? {} : { min: p.min }),
    ...(p.max === null ? {} : { max: p.max }),
  }));
}

/** Settings filled with sample content. Once a caller sets one of `all`, the sample no longer fits the rest. */
const SAMPLE: Partial<Record<Preset, { all: string[]; optional: string[] }>> = {
  "bar-chart": { all: ["bars", "title"], optional: ["note"] },
  drop: { all: ["text", "object"], optional: [] },
  collage: { all: ["image", "title", "text"], optional: ["next", "cutout"] },
  annotate: { all: ["image", "spots"], optional: [] },
};

/** Which sample content would be left beside the caller's own. */
function leftovers(preset: Preset, settings: Settings): string[] {
  const all = SAMPLE[preset]?.all ?? [];
  const missing = all.filter((name) => settings[name] === undefined);
  if (missing.length === 0 || missing.length === all.length) return [];
  return [`${missing.join(", ")} still shows the sample; set it to match your content`];
}

export function sets(preset: Preset, settings: Settings, folder: string): string[] {
  const sample = SAMPLE[preset];
  const own = sample?.all.some((name) => settings[name] !== undefined) ?? false;
  const blank: Settings = {};
  if (own) for (const name of sample?.optional ?? []) blank[name] = "";
  return Object.entries({ ...blank, ...settings }).flatMap(([name, value]) => [
    "--set",
    `${name}=${asText(name, value, folder)}`,
  ]);
}

const CHECKS: Record<string, string> = {
  contrast: "some text is hard to read against what is behind it",
  text_jitter: "moving text shimmers",
  overflow: "text runs out of its box",
  overlap: "texts overlap",
  dropped: "too much on screen: some shapes were left out",
  gpu_cap: "too much on screen: some shapes were left out",
  missing_scene_font: "a font is missing",
};

/** Looks at every frame without drawing it and reports what a viewer would notice. */
export async function check(
  preset: Preset,
  settings: Settings,
  folder = process.cwd(),
): Promise<string[]> {
  const { out, err, code } = await run(preset, [
    "--lint",
    "--json",
    ...sets(preset, settings, folder),
  ]);
  if (!out.startsWith("{"))
    throw new UserError(code === 0 ? "the check returned nothing" : reason(err, out));
  const { frames, findings } = Lint.parse(JSON.parse(out));
  // Dimmed words in `highlight` stay faint, and the rows of cells `dither` is drawn with aren't there to be read. Over
  // someone's footage there is no knowing what is behind.
  const faint =
    (preset === "highlight" && !isOff(settings.dim)) ||
    preset === "dither" ||
    isOff(settings.background);
  const found = Object.entries(CHECKS).flatMap(([key, message]) => {
    // Text passes through low contrast while it fades in.
    const allowed = key === "contrast" ? (faint ? Infinity : frames / 4) : 0;
    return (findings[key] ?? 0) > allowed ? [message] : [];
  });
  return [...new Set(found), ...leftovers(preset, settings)];
}

export function target(file: string, folder: string, allowed: string[]): string {
  const path = resolve(folder, file);
  if (!allowed.includes(extname(path).toLowerCase())) {
    throw new UserError(`The output name must end in ${allowed.join(" or ")}`);
  }
  mkdirSync(dirname(path), { recursive: true });
  return path;
}

async function make(
  preset: Preset,
  settings: Settings,
  folder: string,
  path: string,
  args: string[],
): Promise<{ made: Made; cues: Cue[] }> {
  const start = performance.now();
  const [done, warnings] = await Promise.all([
    run(preset, [...args, ...sets(preset, settings, folder)]).then((result) => {
      if (result.code !== 0) throw new UserError(reason(result.err, result.out));
      return result;
    }),
    // A bad setting is reported by the render itself.
    check(preset, settings, folder).catch(() => []),
  ]);
  if (!existsSync(path)) throw new Error(`no file was written: ${reason(done.err, done.out)}`);
  const seconds = Math.round((performance.now() - start) / 10) / 100;
  return { made: { file: path, seconds, warnings }, cues: done.cues };
}

export const clear = (settings: Settings) => isOff(settings.background);

/** The silent video, and what can be heard in it when. */
export async function film(
  preset: Preset,
  settings: Settings,
  file: string,
  folder = process.cwd(),
): Promise<{ made: Made; cues: Cue[] }> {
  const path = target(
    file,
    folder,
    clear(settings) ? [".mov", ".webm"] : [".mp4", ".mov", ".webm"],
  );
  if (path.toLowerCase().endsWith(".webm") && Bun.which("ffmpeg") === null)
    throw new UserError("Only .webm needs ffmpeg, which isn't installed. Save as .mov instead");
  // Stills and sheets come with warnings. A video that would have them is never made.
  const faults = await check(preset, settings, folder);
  if (faults.length > 0) {
    throw new UserError(
      `Not good enough to export: ${faults.join("; ")}. Look at a still, change settings and try again`,
    );
  }
  return make(preset, settings, folder, path, [
    "-o",
    path,
    // `check` runs beside the render and reports what matters without blocking it.
    "--no-verify",
    ...(clear(settings) ? ["--transparent"] : []),
  ]);
}

export async function still(
  preset: Preset,
  settings: Settings,
  file: string,
  at: number,
  folder = process.cwd(),
): Promise<Made> {
  const path = target(file, folder, [".png"]);
  const { made } = await make(preset, settings, folder, path, [
    "--still",
    path,
    "--at",
    `${at}s`,
    ...(clear(settings) ? ["--transparent"] : []),
  ]);
  return made;
}

/** One picture of `frames` moments, to judge motion without watching the video. */
export async function sheet(
  preset: Preset,
  settings: Settings,
  file: string,
  frames: number,
  folder = process.cwd(),
): Promise<Made> {
  const path = target(file, folder, [".png"]);
  const { made } = await make(preset, settings, folder, path, [
    "--strip",
    path,
    "--frames",
    String(frames),
    "--cols",
    "4",
  ]);
  return made;
}

const BLOODSHOT = { url: "https://github.com/anomalyco/bloodshot", commit: "51d990d" };

/** Fetches Bloodshot at the pinned commit when it is missing, then compiles the presets. */
export async function setup(log: (line: string) => void): Promise<void> {
  if (PACKED) return;
  const at = join(HOME, "engine/bloodshot");
  const step = async (command: string[], cwd = HOME) => {
    log(command.join(" "));
    const code = await Bun.spawn(command, { cwd, stdout: 2, stderr: 2 }).exited;
    if (code !== 0) throw new UserError(`${command[0]} failed`);
  };
  if (!existsSync(at)) {
    await step(["git", "clone", BLOODSHOT.url, at]);
    await step(["git", "checkout", BLOODSHOT.commit], at);
  }
  await step(["./scripts/bloodshot", "setup"], at);
  await step([join(HOME, "engine/build.sh")]);
}
