import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { clear, describe, pickPreset, sheet, still, type Made } from "./engine";
import { PRESETS } from "./presets";
import { join as joinShots, joinSheet, Plan } from "./reel";
import { render } from "./sound";

const preset = z.string().describe("A name from list_presets");
const settings = z
  .record(z.string(), z.unknown())
  .default({})
  .describe(
    'From describe_preset, e.g. {"format":"vertical","title":"Hi"}. Charts take bars as [{"label":"A","value":"12%"}]',
  );

const heard = {
  sound: z
    .boolean()
    .optional()
    .describe(
      "Add music and sound effects timed to the picture. Needs the user's Sonilo key in SONILO_API_KEY, costs them a few cents, takes up to a minute for a short clip and minutes for a long one, and uploads a small copy of the video to Sonilo, so only when they want sound. Do it last",
    ),
  music: z.string().max(2000).optional().describe("What music, in a few words. Turns sound on"),
};

const json = (value: unknown) => ({
  content: [{ type: "text" as const, text: JSON.stringify(value) }],
});

/** Agents refuse pictures of many megabytes, and see no more than this many dots a side. */
const WIDEST = 2000;

async function picture(made: Made, see = false) {
  const full = new Bun.Image(made.file);
  const { width, height } = await full.metadata();
  const scale = Math.min(1, WIDEST / Math.max(width, height));
  const small = full.resize(Math.round(width * scale), Math.round(height * scale));
  // Only a PNG can be see-through.
  const bytes = await (see ? small.png() : small.jpeg({ quality: 88 })).bytes();
  const data = Buffer.from(bytes).toString("base64");
  const mimeType = see ? "image/png" : "image/jpeg";
  return {
    content: [
      { type: "image" as const, data, mimeType },
      { type: "text" as const, text: JSON.stringify(made) },
    ],
  };
}

export async function serve(): Promise<void> {
  const scratch = mkdtempSync(join(tmpdir(), "firemotion-"));
  // Calls can overlap, so each gets its own file.
  const png = () => join(scratch, `${crypto.randomUUID()}.png`);
  const server = new McpServer(
    { name: "firemotion", version: "0.2.0" },
    {
      instructions:
        "Motion graphics from ready-made presets. list_presets, then describe_preset, then look at a sheet or still, change settings, and render_video last. For more than one idea, give join_shots a list of shots: it makes one video with camera moves between them, and after a change only the changed shots are made again. Changing a setting never needs a rebuild: 2D renders in 1 to 7 seconds, 3D takes seconds to minutes. Give file paths in full.",
    },
  );
  server.registerTool("list_presets", { description: "The presets and what each is for" }, () =>
    json(PRESETS),
  );
  server.registerTool(
    "describe_preset",
    {
      description: "Every setting of a preset with its default, limits and meaning",
      inputSchema: {
        preset,
      },
    },
    async (a) => json(await describe(pickPreset(a.preset))),
  );
  server.registerTool(
    "render_still",
    {
      description: "Draw one frame and return the picture, with warnings about readability",
      inputSchema: {
        preset,
        settings,
        at: z.number().min(0).default(2).describe("Seconds into the video"),
      },
    },
    async (a) =>
      picture(await still(pickPreset(a.preset), a.settings, png(), a.at), clear(a.settings)),
  );
  server.registerTool(
    "render_sheet",
    {
      description: "Draw evenly spaced moments in one picture, to judge the motion",
      inputSchema: { preset, settings, frames: z.number().int().min(2).max(24).default(12) },
    },
    async (a) => picture(await sheet(pickPreset(a.preset), a.settings, png(), a.frames)),
  );
  server.registerTool(
    "look_at_joined_shots",
    {
      description: "Draw evenly spaced moments of several joined shots in one picture",
      inputSchema: { ...Plan.shape, frames: z.number().int().min(2).max(24).default(16) },
    },
    async ({ frames, ...plan }) => picture(await joinSheet(plan, png(), frames)),
  );
  server.registerTool(
    "render_video",
    {
      description:
        "Save the video. .mp4, or .mov/.webm for a see-through background (background: false). Replaces a file of that name",
      inputSchema: {
        preset,
        settings,
        file: z.string().describe("Full path to save to"),
        ...heard,
      },
    },
    async (a) => json(await render(pickPreset(a.preset), a.settings, a.file, undefined, a)),
  );
  server.registerTool(
    "join_shots",
    {
      description:
        "Save several shots as one .mp4 with camera moves between them. Each shot is a preset with its settings. Replaces a file of that name",
      inputSchema: { ...Plan.shape, file: z.string().describe("Full path to save to"), ...heard },
    },
    async ({ file, sound, music, ...plan }) =>
      json(await joinShots(plan, file, undefined, { sound, music })),
  );
  await server.connect(new StdioServerTransport());
}
