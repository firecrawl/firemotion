---
name: firemotion
description: Make a motion graphic (headline, number, bar chart, highlighted quote, annotated screenshot, falling object with a playful title, Vox-style photo collage, pixel word) as an MP4 or see-through MOV, landscape, vertical or square. Use when a video needs a graphic, title, chart or cutaway.
---

# Firemotion

Use the MCP tools if they are connected, otherwise the CLI (`src/cli.ts help` in the Firemotion folder). Both take the same settings.

1. `list_presets`, then `describe_preset` for the one you want. Use only settings it lists.
2. `render_sheet`: 12 moments in one picture. Judge the motion there, and `render_still` for detail.
3. Change settings and look again. 2D costs 1 to 6 seconds, so try several.
4. `render_video` once it is right.

## Choosing

- A claim: `headline`. A claim with one number: `big-number`. Several numbers: `bar-chart`.
- Someone else's words: `highlight`. Evidence you have a picture of: `annotate`.
- Something went wrong, a deadline, an idea, or a playful title: `drop`. Pick the `object` that fits the words: clock for time, mug for accidents or mornings, bulb for ideas. Two to five words look best.
- A person, product or place the video is about, and you have a photo: `collage`. Set `x` and `y` to the eyes, or the most telling part, and check them on a still. Set `next` for the second page (2 or 3 short lines, one phrase in *stars*) and `cutout` for the object in its corner, on plain white; leave `next` out to end on the collage. A photo with a pale, plain background engraves best. Use pictures you have the right to use, at least 1000 pixels wide.
- See-through over footage: set `background` to false and save as `.mov` (2D only).

## Making it good

- One idea per graphic. If it needs two sentences, make two.
- Mark the words that matter with `*asterisks*`. Mark one phrase, not three.
- `headline` shows a line or two at a time up close, so keep it to 18 short words. Under about 45 letters looks best.
- Highlight one bar, the one being talked about.
- `format: vertical` for Shorts and Reels. The layout is redone for it, so check it separately.
- Every preset has one fixed look. Pick by content first, then by mood. `accent` is the only colour setting: use it for a brand, the same one across a video.
- `highlight`, `annotate` and `collage` move 12 times a second like cut paper; the rest move smoothly.
- Leave at least a second of stillness at the end for reading: raise `seconds` for longer text.
- Numbers show exactly as you write them ("$1,204", "99.9%"). Write only numbers you can source.
- Render 3D with `quality: draft` until the framing is right, then remove it for the final.

`render_video` refuses a video that isn't good enough and says why. Stills and sheets show the same problems as `warnings`: fix those first.

Set every text a preset shows. If you set the number but not its label, the video is refused, because the sample label would be wrong.

Passing isn't the same as great. Look at the sheet and ask: is there one moment to remember? If not, cut words, pick a stronger number, or choose another preset.
