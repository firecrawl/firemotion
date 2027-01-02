# Working on Firemotion

```bash
bun install
src/cli.ts setup     # once: fetches Bloodshot into engine/ and compiles it (macOS, needs Xcode's command line tools)
src/cli.ts help
```

## Layout

- `films/firemotion/` holds the presets in Blood. `kit.blood` has the shared settings, text fitting and motion. After a change: `engine/build.sh`.
- A new preset is one file there, a line in `main.blood` and a line in `src/presets.ts`.
- `reel.blood` and `src/reel.ts` join shots. It is not a preset.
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

## Comparing speed

`bench/run.py` times the same chart in Firemotion, HyperFrames and Remotion. Close everything else first.
