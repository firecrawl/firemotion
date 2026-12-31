# What the first 10 presets are based on

Researched on 31 December 2026, before any preset was written. View counts are from that search.
Two videos were read as full transcripts. The others were found by search and judged by title, description and
views only; none were watched.

## Videos

| Video | Views | Used for |
|---|---|---|
| Chris Moran, "How VOX breaks the Digital Feel" (transcript read) | 210k | The `paper` look: no pure white, warm background, texture, vignette, 12 drawings a second |
| Chris Moran, "How VOX Directs Your Attention" (transcript read) | 79k | `highlight`, `annotate`: hand-drawn marks, highlighter only on small text, near-steady swipe, redraw 4 times a second |
| Johnny Harris, "How I Make My Maps" | 1.57M | Shows demand for maps (batch 2) |
| Lilly's Tech Tips, Vox style in Canva | 1.3M | Demand |
| Kuzillon, "SMOOTHER animation with FEWER FRAMES" | 912k | Demand for stepped motion |
| RandomAI, "7 GitHub Repos That Make Claude INSANE at Motion Graphics" | 453k | Demand from agent users |
| MoSidd, "Vox-Style… Claude Code & Remotion" | 318k | Demand from agent users |
| Matt Penny, "10 GitHub Repos to 10x Your AI Motion Graphics" | 291k | Demand from agent users |

The vox.style article supplied the ten moves and timings: label up at least 1.5 s, draw a mark in 8–15 frames,
build a chart in 1–2 s then pause, push in 5–10%, one accent colour, lay type out again for each shape.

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

## The 10

| Preset | Starts from | Research applied |
|---|---|---|
| `bar-chart` | Beacon `bars2d` and `planets` | Bars start at zero, one accent bar, exact values at the end |
| `pixel-word` | Beacon `pixels` | Any word, not only FAST |
| `dot-wave` | Beacon `dots` | Loops without a jump |
| `screen-3d` | Beacon `spin_monitor` | Slow camera move |
| `logo-3d` | The flame test | Slow camera move |
| `headline` | New | Words arrive one by one, one emphasised phrase |
| `big-number` | New; rolling digits is also an idea in Alloy | Count length set by number of digits, long hold |
| `highlight` | New | Vox document and highlighter |
| `annotate` | New | Vox pen marks and label |
| `code-card` | New; natural typing is also an idea in Alloy | Commands type, output appears at once |

No Alloy code or artwork is included, because who owns this product is still an open question.
