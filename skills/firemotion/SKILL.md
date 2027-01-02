---
name: firemotion
description: Make a motion graphic (headline, number, bar chart, highlighted quote, annotated screenshot, falling object with a playful title, Vox-style photo collage, pixel word, typewriter dots, 8-bit dithered title, glowing launch text with a button) as an MP4 or see-through MOV, landscape, vertical or square. Use when a video needs a graphic, title, chart or cutaway.
---

# Firemotion

Use the MCP tools if they are connected, otherwise the CLI (`firemotion help`). Both take the same settings.

1. `list_presets`, then `describe_preset` for the one you want. Use only settings it lists.
2. `render_sheet`: 12 moments in one picture. Judge the motion there, and `render_still` for detail.
3. Change settings and look again. 2D takes a few seconds, so try several.
4. `render_video` once it is right.

## Choosing

- A claim or a title: `fold-type`, or `cut-type` for something harder. One number: say it in `fold-type` ("*87%* / of teams / agree"). Several numbers: `bar-chart`.
- Something small that became huge, data, networks, a company's story: `dots`. Loud, playful or a dare, for games, music and launches: `dither`. Calm and premium, ending on a call to action: `glow`.
- Someone else's words: `highlight`. Evidence you have a picture of: `annotate`.
- Something went wrong, a deadline, an idea, or a playful title: `drop`. Pick the `object` that fits the words: clock for time, mug for accidents or mornings, bulb for ideas. Two to five words look best.
- A person, product or place the video is about, and you have a photo: `collage`. Set `x` and `y` to the eyes, or the most telling part, and check them on a still. Set `next` for the second page (2 or 3 short lines, one phrase in *stars*) and `cutout` for the object in its corner, on plain white; leave `next` out to end on the collage. A photo with a pale, plain background engraves best. Use pictures you have the right to use, at least 1000 pixels wide.
- See-through over footage: set `background` to false and save as `.mov` (2D only).

## Several shots in one video

`join_shots` (CLI: `join shots.json -o a.mp4`) takes a list of shots and makes one video. `look_at_joined_shots` (CLI: `-o a.png`) shows moments of it first.

- Write the words of every shot before making any: a hook, one idea per shot, a last shot that says what to do.
- 3 to 6 shots of 3 to 5 seconds. Each join takes about half a second from the end of one shot and the start of the next.
- Change preset between neighbours; two alike in a row look like a mistake.
- `whip` keeps the pace up, `rise` adds to what was said, `zoom` goes into the detail, `paper` starts a new chapter (best into `collage` or `highlight`), `cut` is for a surprise. Use two or three kinds in a video, not all five.
- Set `format` and `accent` once, for all the shots. Changing one shot makes only that one again.

## Sound

Videos are silent unless the user wants sound and has a Sonilo key in `SONILO_API_KEY`. Then pass `sound: true` (CLI: `--sound`) for music and effects that land with the picture, or `music: "slow piano"` (CLI: `--music`) to say what music. You don't describe the effects: each look knows when things hit.

- Do it last, on the version the user likes. It costs them a little each time, takes up to a minute for a short clip and minutes for a long one, and sends Sonilo a small copy of the video.
- It is made anew each time, so the same video never sounds the same twice. You can't hear it: ask the user to listen.
- If it fails, the silent video is kept and `warnings` says why.

## Making it good

- One idea per graphic. If it needs two sentences, make two.
- Mark the words that matter with `*asterisks*`. Mark one phrase, not three.
- `fold-type`: split the sentence where you would breathe, with / between. Five or six phrases of one to three words look best. Mark one or two words.
- `dots`: the lines tell one story in order: one thing, more of it, how it connects, all of it. With two lines you get the first and the last; leave it 10 seconds for four.
- `dither`: one to three short words a phrase, the shorter the bigger. The last one is the punchline.
- `glow`: write lines a person would say out loud, and a button that starts with a verb. Empty `button` ends on the last line.
- `annotate`: look at the picture first and measure each detail in percent of its width and height. Visit them in the order that builds to the best one, and check with a sheet that each mark sits on its detail.
- Highlight one bar, the one being talked about.
- `format: vertical` for Shorts and Reels. The layout is redone for it, so check it separately.
- Every preset has one fixed look. Pick by content first, then by mood. `accent` is the only colour setting: use it for a brand, the same one across a video.
- `collage` moves 12 times a second like cut paper; the rest move smoothly.
- Leave at least a second of stillness at the end for reading: raise `seconds` for longer text.
- Numbers show exactly as you write them ("$1,204", "99.9%"). Write only numbers you can source.
- Render 3D with `quality: draft` until the framing is right, then remove it for the final.

`render_video` refuses a video that isn't good enough and says why. Stills and sheets show the same problems as `warnings`: fix those first.

Set every text a preset shows. If you set the number but not its label, the video is refused, because the sample label would be wrong.

Passing isn't the same as great. Look at the sheet and ask: is there one moment to remember? If not, cut words, pick a stronger number, or choose another preset.
