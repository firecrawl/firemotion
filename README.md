# Firemotion

Motion graphics for agents: 8 presets, 2D and 3D, each with a look of its own, landscape, vertical or square, used through a CLI or MCP. An agent changes settings, never code, so a new 2D video takes 1 to 6 seconds. Built on [Bloodshot](https://github.com/anomalyco/bloodshot).

```bash
bun install
src/cli.ts setup            # once: fetches Bloodshot into engine/ and compiles (macOS)
src/cli.ts help
src/cli.ts render bar-chart -o chart.mp4 --set format=vertical --set accent=#0A7D4B
```

MCP, for any client that runs stdio servers:

```json
{ "mcpServers": { "firemotion": { "command": "bun", "args": ["/full/path/to/firemotion/src/cli.ts", "mcp"] } } }
```

`skills/firemotion/SKILL.md` teaches an agent when to use which preset and how to judge the result.

## Presets

| Preset | For |
|---|---|
| `headline` | The camera whips line to line, pulls back, one phrase is struck |
| `big-number` | The camera runs along a number as it rolls, then flies back as it lands |
| `bar-chart` | Up to 12 amounts (8 vertical); the camera climbs with the winner |
| `highlight` | The camera follows a highlighter over a page of text |
| `annotate` | A fast push into a picture, then a pen mark and label |
| `drop` | A flat, grainy clock, mug or bulb falls and breaks; hand-cut words drop in |
| `collage` | A photo is torn up and pasted back together beside a title on yellow strips, then the camera whips to a printed page with the photo as an engraving |
| `pixel-word` | A 3D toy of glossy cubes bursts and its rubble builds a word |

Where each idea comes from is in `docs/RESEARCH.md`.

## Working on it

- `films/firemotion/` holds the presets in Blood. `kit.blood` has the shared settings, text fitting and motion. After a change: `engine/build.sh`.
- A new preset is one file there, a line in `main.blood` and a line in `src/presets.ts`.
- `bun test` checks every preset: readable in each shape and with other brand colours, repeatable, clear errors.
- `engine/bloodshot/` is a clone pinned to one commit (`src/engine.ts`), not part of this repo.

## The bar for a preset

Its defaults, and anything an agent can set, must look like a studio made it. A preset ships when:

1. **One hero moment.** Something lands, and the light, sparks or camera answer it.
2. **It never freezes.** The camera or the light moves until the last frame.
3. **It fills the frame** in landscape, vertical and square, each with its own layout.
4. **It has depth.** Use `Look.ground`, `Look.strike` and `Look.tilt` from `kit.blood`, never a flat fill.
5. **Bad input is refused** with a sentence saying what to change, not drawn badly.
6. **Someone looked** at a sheet in both shapes and would post it.
7. **The camera has a reason.** It goes to the word or number that matters, makes one quick move, then holds for about a second plus a quarter second a word. Blur only while it moves. Big type that zooms is drawn with `bloodshot.DisplayLine`; ordinary text goes through `Look.tags` or `Block.through`, or it shimmers.
8. **One world per preset.** Its colours, light, texture, type and movement are fixed and unlike any other preset's. No style setting; `accent` is the only colour an agent can change.

`render` checks every frame first and refuses to export a video with unreadable, overlapping, cut-off or shimmering text.

## Limits

No sound. Only checked on an Apple silicon Mac. 3D takes far longer than 2D.

## Licence

[MIT](LICENSE), except the fonts: they are under the SIL Open Font License, each with its licence in `fonts/`. `FiremotionItalic.ttf` is cut from Playfair Display and the `FiremotionPage` fonts from Playfair, renamed because they are changed copies. Bloodshot is fetched separately and has its own licence.
