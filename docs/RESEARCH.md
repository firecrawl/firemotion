# What the first presets are based on

Researched on 31 December 2026, before any preset was written. View counts are from that search.
Two videos were read as full transcripts. The others were found by search and judged by title, description and
views only; none were watched.

## Videos

| Video | Views | Used for |
|---|---|---|
| Chris Moran, "How VOX breaks the Digital Feel" (transcript read) | 210k | The `highlight` paper look: no pure white, warm background, texture, vignette, 12 drawings a second |
| Chris Moran, "How VOX Directs Your Attention" (transcript read) | 79k | `highlight`, `annotate`: hand-drawn marks, highlighter only on small text, near-steady swipe, redraw 4 times a second |
| Johnny Harris, "How I Make My Maps" | 1.57M | Shows demand for maps (batch 2) |
| Lilly's Tech Tips, Vox style in Canva | 1.3M | Demand |
| Kuzillon, "SMOOTHER animation with FEWER FRAMES" | 912k | Demand for stepped motion |
| RandomAI, "7 GitHub Repos That Make Claude INSANE at Motion Graphics" | 453k | Demand from agent users |
| MoSidd, "Vox-Style… Claude Code & Remotion" | 318k | Demand from agent users |
| Matt Penny, "10 GitHub Repos to 10x Your AI Motion Graphics" | 291k | Demand from agent users |

The vox.style article supplied the ten moves and timings: label up at least 1.5 s, draw a mark in 8–15 frames,
build a chart in 1–2 s then pause, push in 5–10%, one accent colour, lay type out again for each shape.

## Camera and motion rules

Searched later the same day. These come from search excerpts, many of them guides written for AI agents. No video was
studied frame by frame, and the guides disagree: some never move the camera over text, others make it part of the text.
Moving between lines and stopping to read satisfies both.

- The camera moves for a reason, to the thing that matters. One main movement at a time.
- One quick move with a soft stop, then hold about 1 s plus 0.25 s a word. A small drift keeps the hold alive.
- A whip takes 0.3–0.5 s. Blur belongs to fast moves only; settled text is sharp.
- Parts start and stop a little apart. Strong contrast of speed and size, with one big hit; a shake lasts 0.25–0.4 s.

Sources: givemotion/givemotion (motion-design, kinetic-type), iart-ai/motion-design-skills (shot-composition),
megomaged/claude-motion-studio (camera-moves), VisualxIntelligence/motion-tools-and-skills (craft-rules),
PHANTOMTONYT/motion-design-skills (kinetic-typography), winchxyz/motion-studio (motion-craft), motionwritten.com/atlas/camera.
Ideas and timings only; no code was copied and their licences were not checked.

## Skill repositories

Ideas, rules and timings only. No code was copied: they are written for HTML, Remotion or After Effects.

| Repository | Licence | Taken |
|---|---|---|
| varghq/skills | MIT | Safe areas, type sizes, reading time, chart and counter timings |
| charlie947/motion-graphics-skills | MIT | Values shown exactly as given, a label for sample data, bold condensed type |
| iart-ai/motion-skills | MIT | Easing by purpose: ease-out to arrive, ease-in-out to move |
| harshpuri84/vox-explainer-kit | MIT | Few motion types, layered depth |
| Barty-Bart/motion-graphics, Mort1d/motion-graphics-skills, Ai-Leslie/Leslie-vox-style.skill, Chrixtia/open-mograph, krisyangdev/motionboard, audrey-560/hyperframes-tactile-collage | MIT | Looked at, nothing specific taken |
| sfsajid91/vox-motion-graphics | None | Looked at only. No licence means no reuse |

## The presets

| Preset | Starts from | Research applied |
|---|---|---|
| `bar-chart` | Beacon `bars2d` and `planets` | Bars start at zero, one accent bar, exact values at the end, the camera climbs with the winner, which overshoots and settles |
| `pixel-word` | Beacon `pixels` | Any word, not only FAST |
| `highlight` | New | Vox document and highlighter, the camera rests on each line so it can be read |
| `annotate` | New | Vox pen marks and notes on a real photo, several details in turn, the whole picture before and after |
| `drop` | New | The flat, grainy look of Jordan Scott's film [Butter Fingers](https://www.j-scott.com/butterfingers), from its stills only: one flat ground, shading that breaks into grain, a dry-brush shadow, one object low in empty space. The movement is ours. |
| `collage` | New | Vox paper look, from stills of two tutorials. First shot: torn pieces in different inks, one strip out of line, map paper showing through, charcoal loops. Second: a thin condensed Didone with a heavy italic, yellow and red discs, red pencil, newsprint, a stitched edge and the photo as an engraving. Paper moves 12 times a second, the camera glides |

Two [Higgsfield](https://higgsfield.ai/@sanjii/blogs/100-vox-style-motion-graphic) [guides](https://higgsfield.ai/@learnwithkayo/blogs/vox-style-collage-animations-with-claude) to this style were read too. The first pays a video model for every shot; the second makes cutouts with an image model and animates them in code. Neither is used. The sample portrait is of nobody; it and the lamp were made with GPT Image 2.6. The papers are painted by `art/collage.py`. The engraving is made while rendering: slanting lines are mixed into the photo and hardened, so they come out thick in its shadows.

The objects in `drop` are our own, painted by `art/drop.py` (`uv run art/drop.py`). Nothing from the film is copied or included.

No Alloy code or artwork is included, because who owns this product is still an open question.

## Looks studied on social video

Found with Firecrawl's Alexandria. We studied the timing, camera and layout, then drew our own.

| Look | Studied | What we took |
|---|---|---|
| `cut-type` | [graphikarim](https://www.tiktok.com/@graphikarim/video/7568150592942509326) | Two tones, and a jump in size on every phrase |
| `rolling-letters` | [motionvibe.7](https://www.tiktok.com/@motionvibe.7/video/7634607005172272406) | Letters with weight that turn into place, and a colour flip on a landing |
| `fold-type` | [motioninmylife21](https://www.tiktok.com/@motioninmylife21/video/7491314297977556232) | Words on two walls that meet at a corner, and a camera that swings round to each |

The next three were sent in by the person the looks are made for, and studied from the makers' own pages.

| Look | Studied | What we took |
|---|---|---|
| `dots` | [Introducing Index by Parallel](https://www.behance.net/gallery/251986353/INTRODUCING-INDEX-BY-PARALLEL), Please Call Me Champ | One dot that plays every part, small typewriter words, and quiet paper that gives way to a dark sky. The falling dots are worked out with real weight and collisions; the dot that eats the page and ends as the full stop is ours |
| `dither` | [The Dark Knight](https://www.behance.net/gallery/255019009/The-Dark-Knight), Mat Voyce | Big ordered-dither pixels in three flat colours, a swarm, one frame of opposite colours. The scenes are ours, and nothing from the film or the character is used |
| `glow` | [n8n AI SaaS Product Video](https://www.behance.net/gallery/247536937/n8n-AI-SaaS-Product-Video), Really Good Videos | Light letters that come out of a blur while a gradient passes through them, and a sun on the horizon. The sun that shrinks into the button is ours |

## Pictures and fonts

- `dots`: IBM Plex Mono by IBM. `glow`: Outfit by the Outfit Project Authors, its light weight cut from the variable font. Both SIL Open Font License.
- `dither`: `fonts/FiremotionCells.ttf` is ours, made by `art/cells.py`. Its 256 letters are every way to fill a block of four by two cells, so a whole picture of 32,400 cells is drawn as text.

- `assets/moon.jpg`: Buzz Aldrin on the Moon, photographed by Neil Armstrong on Apollo 11, NASA (AS11-40-5903), cropped. NASA's photos are not under copyright. NASA does not endorse Firemotion.
- `annotate`'s notes: Caveat Brush by Impallari Type, SIL Open Font License.
