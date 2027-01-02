<div align="center">

<img src="docs/media/promo.webp" width="100%" alt="A film made with Firemotion: a clock falls and breaks, words fold round a corner, a highlighter runs over a quote, a torn-paper portrait">

# Firemotion

**Motion graphics your agent makes in seconds.**

[Website](https://firemotion.dev) · [Install](#install) · [The styles](#the-styles) · [Speed](#speed) · [Contributing](CONTRIBUTING.md)

![Licence: MIT](https://img.shields.io/badge/licence-MIT-FA5D19) ![macOS, Apple silicon](https://img.shields.io/badge/macOS-Apple%20silicon-262626) ![Beta](https://img.shields.io/badge/status-beta-262626)

</div>

Tell Claude Code, Codex or any agent that speaks MCP what the video should say. It picks a style, fills it in, checks the picture and hands you an MP4. There is no timeline, and your agent writes no animation code.

> Make a vertical video from these numbers: 2024 was 12k users, 2025 was 48k, 2026 was 210k. Open with a big claim, end on our name.

## Why Firemotion

- **Fast.** A 2D video takes one to seven seconds. Change a word and it is back before you have switched windows.
- **Designed, not generated.** Each style is a finished piece of motion design with its own camera, type, light and movement. Your agent changes the words and numbers, never the craft.
- **It checks its own work.** Every frame is checked before export. Text that is cut off, overlapping, too faint or shimmering is refused, with a sentence saying what to fix.
- **Every shape.** Landscape, vertical and square, each with its own layout.
- **One film from many shots.** Join styles with whips, zooms and torn paper. Change one shot and only that one is made again.
- **Nothing heavy underneath.** No Chrome, no three.js, no Blender, no ffmpeg (only `.webm` files need that one). One small program draws straight on your graphics chip, in 2D and 3D.
- **Runs on your Mac.** No account, no API key, no upload, unless you turn on sound.

## Install

```bash
curl -fsSL https://firemotion.dev/install | sh
```

Needs a Mac with Apple silicon and macOS 15 or later. It goes into `~/.firemotion`; delete that folder to remove it.

Then connect your agent:

**Claude Code**

```bash
claude mcp add --scope user firemotion -- ~/.firemotion/firemotion mcp
```

**Codex**

```bash
codex mcp add firemotion -- ~/.firemotion/firemotion mcp
```

**Cursor and others**

```json
{ "mcpServers": { "firemotion": { "command": "/Users/you/.firemotion/firemotion", "args": ["mcp"] } } }
```

Now ask for a video.

## The styles

<table>
<tr>
<td width="33%"><a href="https://firemotion.dev/styles/"><img src="https://firemotion.dev/looks/dither-wide.jpg" alt="Dither"></a><br><b>Dither</b> <code>dither</code><br>Loud and playful</td>
<td width="33%"><a href="https://firemotion.dev/styles/"><img src="https://firemotion.dev/looks/glow-wide.jpg" alt="Glow"></a><br><b>Glow</b> <code>glow</code><br>A calm launch</td>
<td width="33%"><a href="https://firemotion.dev/styles/"><img src="https://firemotion.dev/looks/dots-wide.jpg" alt="Dots"></a><br><b>Dots</b> <code>dots</code><br>Small becomes huge</td>
</tr>
<tr>
<td width="33%"><a href="https://firemotion.dev/styles/"><img src="https://firemotion.dev/looks/collage-wide.jpg" alt="Collage"></a><br><b>Collage</b> <code>collage</code><br>A person or place</td>
<td width="33%"><a href="https://firemotion.dev/styles/"><img src="https://firemotion.dev/looks/pixel-word-wide.jpg" alt="Pixel word"></a><br><b>Pixel word</b> <code>pixel-word</code><br>A punchline, in 3D</td>
<td width="33%"><a href="https://firemotion.dev/styles/"><img src="https://firemotion.dev/looks/fold-type-wide.jpg" alt="Fold type"></a><br><b>Fold type</b> <code>fold-type</code><br>A claim or an opener</td>
</tr>
<tr>
<td width="33%"><a href="https://firemotion.dev/styles/"><img src="https://firemotion.dev/looks/drop-wide.jpg" alt="Drop"></a><br><b>Drop</b> <code>drop</code><br>Something broke</td>
<td width="33%"><a href="https://firemotion.dev/styles/"><img src="https://firemotion.dev/looks/cut-type-wide.jpg" alt="Cut type"></a><br><b>Cut type</b> <code>cut-type</code><br>A hard-hitting line</td>
<td width="33%"><a href="https://firemotion.dev/styles/"><img src="https://firemotion.dev/looks/rolling-letters-wide.jpg" alt="Rolling letters"></a><br><b>Rolling letters</b> <code>rolling-letters</code><br>One happy word</td>
</tr>
<tr>
<td width="33%"><a href="https://firemotion.dev/styles/"><img src="https://firemotion.dev/looks/annotate-wide.jpg" alt="Annotate"></a><br><b>Annotate</b> <code>annotate</code><br>A photo or screenshot</td>
<td width="33%"><a href="https://firemotion.dev/styles/"><img src="https://firemotion.dev/looks/bar-chart-wide.jpg" alt="Bar chart"></a><br><b>Bar chart</b> <code>bar-chart</code><br>Comparing amounts</td>
<td width="33%"><a href="https://firemotion.dev/styles/"><img src="https://firemotion.dev/looks/highlight-wide.jpg" alt="Highlight"></a><br><b>Highlight</b> <code>highlight</code><br>A quote or an article</td>
</tr>
</table>

[Watch them all move](https://firemotion.dev/styles/), wide and tall.

## Speed

The same six-second bar chart, from command to finished MP4:

| Tool | With motion blur | Without |
| --- | --- | --- |
| **Firemotion** | **2.1 s** | always on |
| HyperFrames | 4.1 s | 3.7 s |
| Remotion | 8.4 s | 3.9 s |

1920 × 1080 at 30 frames a second on an Apple M5 Pro with 48 GB, each tool on its default settings, middle of three runs. Firemotion's time includes checking every frame. Run it yourself with [`bench/run.py`](bench/run.py).

## From the command line

```bash
firemotion list                 # every style and its settings
firemotion render fold-type -o users.mp4 --set "text=*210k* / people / signed up / this year" --set format=vertical
firemotion join shots.json -o film.mp4     # or -o film.png for 12 moments in one picture
```

```json
{
  "format": "vertical",
  "shots": [
    { "preset": "drop", "settings": { "text": "The launch video is *late*", "object": "clock", "seconds": 3.5 } },
    { "preset": "fold-type", "join": "whip", "settings": { "text": "Tell your agent / get it / *in seconds*" } }
  ]
}
```

`join` is `whip` (sideways), `rise` (up), `paper` (a torn sheet is pulled over), `zoom` (through) or `cut`. Finished shots are kept in `~/.cache/firemotion` for a week, so after a change only the changed shots are made again.

## Sound

Videos are silent by default. With a [Sonilo](https://platform.sonilo.com) key, music and sound effects can be made to fit: the clock hits the floor and you hear it. Each style tells Sonilo when things happen.

```bash
export SONILO_API_KEY=...
firemotion render drop -o late.mp4 --sound
firemotion join shots.json -o film.mp4 --music "warm, slow piano"
```

For Claude Code, add `-e SONILO_API_KEY=...` to the `claude mcp add` command. Sonilo charges your account per second of video, and a small copy of the video is uploaded to them. Up to a minute for a short clip; a 30-second film took two minutes.

[The skill](skills/firemotion/SKILL.md) teaches an agent when to use which style and how to judge the result.

## Not there yet

- macOS on Apple silicon only.
- Twelve styles so far, and more on the way.
- The 3D style, `pixel-word`, takes far longer than the 2D ones.

## Built on

[Bloodshot](https://github.com/anomalyco/bloodshot), which draws and encodes every frame on the graphics chip. Made at [Firecrawl](https://www.firecrawl.dev).

## Licence

[MIT](LICENSE), except the fonts: they are under the SIL Open Font License, each with its licence in `fonts/`. `FiremotionItalic.ttf` is cut from Playfair Display and the `FiremotionPage` fonts from Playfair, renamed because they are changed copies. Bloodshot is fetched separately and has its own licence. So does the copy of GSAP in `bench/`, which only the speed comparison uses.
