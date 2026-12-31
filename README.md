# Firemotion

Motion graphics for agents: 10 presets, 2D and 3D, landscape, vertical or square, used through a CLI or MCP. An agent changes settings, never code, so a new 2D video takes about a second. Built on [Bloodshot](https://github.com/anomalyco/bloodshot).

```bash
bun install
src/cli.ts setup            # once: fetches Bloodshot into engine/ and compiles (macOS)
src/cli.ts help
src/cli.ts render bar-chart -o chart.mp4 --set format=vertical --set style=paper
```

MCP, for any client that runs stdio servers:

```json
{ "mcpServers": { "firemotion": { "command": "bun", "args": ["/full/path/to/firemotion/src/cli.ts", "mcp"] } } }
```

`skills/firemotion/SKILL.md` teaches an agent when to use which preset and how to judge the result.

## Presets

| Preset | For |
|---|---|
| `headline` | Words arriving one by one, one phrase set apart |
| `big-number` | One number rolling to its exact value |
| `bar-chart` | Up to 8 amounts, one in the accent colour |
| `highlight` | A highlighter over a page of text |
| `annotate` | A pen mark and label on a picture |
| `code-card` | Commands typing themselves |
| `pixel-word` | A pixel shape bursts and its rubble builds a word |
| `dot-wave` | A looping field of dots |
| `screen-3d` | A screenshot on a turning monitor, phone or panel |
| `logo-3d` | An SVG as a thick turning solid |

Where each idea comes from is in `docs/RESEARCH.md`.

## Working on it

- `films/firemotion/` holds the presets in Blood. `kit.blood` has the shared settings, text fitting and motion. After a change: `engine/build.sh`.
- A new preset is one file there, a line in `main.blood` and a line in `src/presets.ts`.
- `bun test` checks every preset: readable in each shape and style, repeatable, clear errors.
- `engine/bloodshot/` is a clone pinned to one commit (`src/engine.ts`), not part of this repo.

## Limits

No sound. Only checked on an Apple silicon Mac. 3D takes far longer than 2D. Fonts are open source, each with its licence in `fonts/`.
