---
name: firemotion
description: Make a motion graphic (headline, number, bar chart, highlighted quote, annotated screenshot, typed command, pixel word, dot background, 3D screen, 3D logo) as an MP4 or see-through MOV, landscape, vertical or square. Use when a video needs a graphic, title, chart or cutaway.
---

# Firemotion

Use the MCP tools if they are connected, otherwise the CLI (`src/cli.ts help` in the Firemotion folder). Both take the same settings.

1. `list_presets`, then `describe_preset` for the one you want. Use only settings it lists.
2. `render_sheet`: 12 moments in one picture. Judge the motion there, and `render_still` for detail.
3. Change settings and look again. 2D costs 1 to 3 seconds, so try several.
4. `render_video` once it is right.

## Choosing

- A claim: `headline`. A claim with one number: `big-number`. Several numbers: `bar-chart`.
- Someone else's words: `highlight`. Evidence you have a picture of: `annotate`.
- A product: `screen-3d` with a real screenshot. A brand: `logo-3d` with its SVG.
- See-through over footage: set `background` to false and save as `.mov` (2D only).

## Making it good

- One idea per graphic. If it needs two sentences, make two.
- Mark the words that matter with `*asterisks*`. Mark one phrase, not three.
- Highlight one bar, the one being talked about.
- `format: vertical` for Shorts and Reels. The layout is redone for it, so check it separately.
- Keep `style`, `accent` and `font` the same across one video.
- `paper` moves 12 times a second like cut paper; `dark` and `light` move smoothly.
- Leave at least a second of stillness at the end for reading: raise `seconds` for longer text.
- Numbers show exactly as you write them ("$1,204", "99.9%"). Write only numbers you can source.
- Render 3D with `quality: draft` until the framing is right, then remove it for the final.

`render_video` refuses a video that isn't good enough and says why. Stills and sheets show the same problems as `warnings`: fix those first.

Set every text a preset shows. If you set the number but not its label, the video is refused, because the sample label would be wrong.

Passing isn't the same as great. Look at the sheet and ask: is there one moment to remember? If not, cut words, pick a stronger number, or choose another preset.
