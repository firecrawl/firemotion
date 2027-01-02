import { afterAll, beforeAll, describe as group, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { HOME } from "../src/engine";

const folder = mkdtempSync(join(tmpdir(), "firemotion-mcp-"));
afterAll(() => rmSync(folder, { recursive: true }));

group("MCP", () => {
  const client = new Client({ name: "test", version: "1.0.0" });
  beforeAll(() =>
    client.connect(
      new StdioClientTransport({
        command: "bun",
        args: [join(HOME, "src/cli.ts"), "mcp"],
        cwd: folder,
      }),
    ),
  );
  afterAll(() => client.close());

  test("lists its tools", async () => {
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name)).toEqual([
      "list_presets",
      "describe_preset",
      "render_still",
      "render_sheet",
      "look_at_joined_shots",
      "render_video",
      "join_shots",
    ]);
  });

  test("returns a picture, saves a video and explains a mistake", async () => {
    const file = join(folder, "mcp.mp4");
    const [picture, video, mistake] = await Promise.all([
      client.callTool({
        name: "render_still",
        arguments: { preset: "fold-type", settings: { text: "Hi / *there*" } },
      }),
      client.callTool({
        name: "render_video",
        arguments: { preset: "bar-chart", settings: { format: "vertical" }, file },
      }),
      client.callTool({ name: "render_still", arguments: { preset: "nope" } }),
    ]);
    expect(picture.content).toMatchObject([
      { type: "image", mimeType: "image/jpeg" },
      { type: "text" },
    ]);
    expect(video.isError).toBeFalsy();
    expect(Bun.file(file).size).toBeGreaterThan(10_000);
    expect(mistake).toMatchObject({ isError: true });
    expect(JSON.stringify(mistake.content)).toContain("bar-chart");
  }, 20_000);
});
