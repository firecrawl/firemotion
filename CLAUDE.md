# Firemotion

Read `README.md` for the layout and `docs/RESEARCH.md` for where each preset comes from.

- Bun, not Node or npm: `bun test`, `bun run typecheck`, `bun add --exact`.
- After changing `films/firemotion/*.blood`, run `engine/build.sh`. Tests use the compiled program.
- `engine/bloodshot/` is a pinned clone. Never edit it: `build.sh` copies the presets in.
- Text goes through `fit` and numbers through `figure` in `kit.blood`, so nothing overflows and values show as written.
- Look at a `sheet` in landscape and vertical after a visual change. The checks can't judge taste.
- Never copy code from the sources in `docs/RESEARCH.md` without checking their licence there.

## Testing

`bun test`, then `.harness/hooks/check-all.sh`, before every commit.
