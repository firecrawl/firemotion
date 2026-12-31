import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { describe, pickPreset, render, sheet, still, type Made } from "./engine";
import { PRESETS } from "./presets";

const preset = z.string().describe("A name from list_presets");
const settings = z
  .record(z.string(), z.unknown())
  .default({})
  .describe(
    'From describe_preset, e.g. {"format":"vertical","title":"Hi"}. Charts take bars as [{"label":"A","value":"12%"}]',
  );

const json = (value: unknown) => ({
  content: [{ type: "text" as const, text: JSON.stringify(value) }],
});

async function picture(made: Made) {
  const data = Buffer.from(await Bun.file(made.file).arrayBuffer()).toString("base64");
  return {
    content: [
      { type: "image" as const, data, mimeType: "image/png" },
      { type: "text" as const, text: JSON.stringify(made) },
    ],
  };
}

export async function serve(): Promise<void> {
  const scratch = mkdtempSync(join(tmpdir(), "firemotion-"));
  // Calls can overlap, so each gets its own file.
  const png = () => join(scratch, `${crypto.randomUUID()}.png`);
  const server = new McpServer(
    { name: "firemotion", version: "0.1.0" },
    {
      instructions:
        "Motion graphics from ready-made presets. list_presets, then describe_preset, then look at a sheet or still, change settings, and render_video last. Changing a setting never needs a rebuild: 2D renders in about a second, 3D takes seconds to minutes. Give file paths in full.",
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
        style: z.enum(["paper", "dark", "light"]).optional().describe("Show this style's colours"),
      },
    },
    async (a) => json(await describe(pickPreset(a.preset), a.style)),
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
    async (a) => picture(await still(pickPreset(a.preset), a.settings, png(), a.at)),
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
    "render_video",
    {
      description:
        "Save the video. .mp4, or .mov/.webm for a see-through background (background: false). Replaces a file of that name",
      inputSchema: { preset, settings, file: z.string().describe("Full path to save to") },
    },
    async (a) => json(await render(pickPreset(a.preset), a.settings, a.file)),
  );
  await server.connect(new StdioServerTransport());
}
