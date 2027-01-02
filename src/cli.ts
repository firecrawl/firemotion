#!/usr/bin/env bun
import { parseArgs } from "node:util";
import {
  check,
  describe,
  pickPreset,
  setup,
  sheet,
  still,
  UserError,
  type Settings,
} from "./engine";
import { serve } from "./mcp";
import { join, joinSheet } from "./reel";
import { PRESETS } from "./presets";
import { render, type Sound } from "./sound";

const HELP = `firemotion: motion graphics for agents. Answers are JSON.

  firemotion list                              the presets and what each is for
  firemotion describe <preset>                 every setting, its default and limits
  firemotion still <preset> --at 2 -o a.png    one frame
  firemotion sheet <preset> -o a.png           12 moments in one picture
  firemotion render <preset> -o a.mp4          the video
  firemotion join shots.json -o a.mp4          several shots as one video, with camera moves between
  firemotion join shots.json -o a.png          12 moments of it in one picture
  firemotion check <preset>                    look for unreadable or cut-off text
  firemotion mcp                               serve the same over MCP (stdio)
  firemotion setup                             fetch Bloodshot and compile

Settings: --set name=value (repeat), or --json '{"title":"Hi"}', or --json file.json
Shots: {"format":"vertical","accent":"#FF5C1A","shots":[{"preset":"fold-type","settings":{"text":"Hi / *there*"}},
       {"preset":"drop","join":"whip","settings":{...}}]}. join is whip, rise, paper, zoom or cut
See-through video: --set background=false -o a.mov
Sound: --sound, or --music "slow piano" to say what music. Needs a Sonilo key in SONILO_API_KEY. Takes up to
a minute for a short clip, minutes for a long one, and uploads a small copy of the video to Sonilo`;

const print = (text: string) => process.stdout.write(`${text}\n`);

/** Accepts JSON text or the path of a JSON file. */
async function fromJson(source: string): Promise<Settings> {
  const text = source.trim().startsWith("{") ? source : await Bun.file(source).text();
  const value: unknown = JSON.parse(text);
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new UserError("--json must be an object of settings");
  }
  return { ...value };
}

function fromSet(pair: string): [string, string] {
  const cut = pair.indexOf("=");
  if (cut < 1) throw new UserError(`--set needs name=value, not "${pair}"`);
  return [pair.slice(0, cut), pair.slice(cut + 1)];
}

function number(name: string, text: string): number {
  const value = Number(text);
  if (text.trim() === "" || !Number.isFinite(value) || value < 0)
    throw new UserError(`--${name} needs a number, not "${text}"`);
  return value;
}

async function main(): Promise<unknown> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      set: { type: "string", multiple: true, default: [] },
      json: { type: "string" },
      out: { type: "string", short: "o" },
      at: { type: "string", default: "2" },
      frames: { type: "string", default: "12" },
      sound: { type: "boolean", default: false },
      music: { type: "string" },
      help: { type: "boolean", short: "h", default: false },
    },
  });
  const [command, name = ""] = positionals;
  if (values.help || command === undefined || command === "help") return HELP;
  if (command === "list") return PRESETS;
  if (command === "setup")
    return setup((line) => process.stderr.write(`${line}\n`)).then(() => ({ ready: true }));
  if (command === "mcp") return serve();
  const sound: Sound = { sound: values.sound, music: values.music };
  if (command === "join") {
    if (values.out === undefined) throw new UserError("Say where to save it with -o");
    const plan = await fromJson(name || (values.json ?? ""));
    return values.out.toLowerCase().endsWith(".png")
      ? joinSheet(plan, values.out, number("frames", values.frames))
      : join(plan, values.out, process.cwd(), sound);
  }
  const settings: Settings = {
    ...(values.json === undefined ? {} : await fromJson(values.json)),
    ...Object.fromEntries(values.set.map(fromSet)),
  };
  const out = () => {
    if (values.out === undefined) throw new UserError("Say where to save it with -o");
    return values.out;
  };
  switch (command) {
    case "describe":
      return describe(pickPreset(name));
    case "check":
      return { warnings: await check(pickPreset(name), settings) };
    case "still":
      return still(pickPreset(name), settings, out(), number("at", values.at));
    case "sheet":
      return sheet(pickPreset(name), settings, out(), number("frames", values.frames));
    case "render":
      return render(pickPreset(name), settings, out(), process.cwd(), sound);
    default:
      throw new UserError(`No command called "${command}". Try: firemotion help`);
  }
}

try {
  const answer = await main();
  if (typeof answer === "string") print(answer);
  else if (answer !== undefined) print(JSON.stringify(answer, null, 2));
} catch (error) {
  // Bad flags and bad JSON are the caller's to fix too, so none of these need a stack trace.
  print(JSON.stringify({ error: error instanceof Error ? error.message : String(error) }));
  process.exitCode = 1;
}
