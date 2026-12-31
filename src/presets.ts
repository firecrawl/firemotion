/** What each preset is for, so an agent can choose without rendering all of them. */
export const PRESETS = {
  headline:
    "Dark, glowing embers. The camera starts close, whips from line to line, then pulls back as one *phrase* is struck. Openers, section titles, claims.",
  "big-number":
    "Blue glass, app windows drifting in depth. The camera runs along the digits as they lock, then flies back to show the number and its label. A single result or statistic.",
  "bar-chart":
    "Bright white studio. The camera reads the title, climbs with the winning bar, then shows the whole chart. One bar in the accent colour. Comparing up to 12 amounts, 8 in vertical.",
  highlight:
    "Textured paper. The camera follows a highlighter over the *marked words*, then shows the whole page. Quotes, documents, articles.",
  annotate:
    "Yellow halftone print. Shows the whole picture, then pushes fast to one spot, circles it in red pen and names it. Screenshots, charts, maps, photos.",
  drop: "Flat, grainy cut-outs on teal. An alarm clock, a mug of coffee or a light bulb falls, hits the floor and loses a part; a few hand-cut words drop in after it. Something went wrong, a deadline, an idea, a playful title.",
  collage: "Paper documentary look, two shots. A photo is ripped into tinted pieces and pasted back together beside a title on yellow strips; the camera whips across to a printed page: thin serif with a heavy italic, yellow disc, red pencil, the photo as an engraving and an old-print object. A person, product or place the video is about; chapter openers.",
  "pixel-word":
    "3D voxel stage. A toy of glossy cubes is struck, bursts, and the rubble builds a word of up to 8 characters while the camera swings round. A punchline or intro.",
} as const;

export type Preset = keyof typeof PRESETS;

export function isPreset(name: string): name is Preset {
  return Object.hasOwn(PRESETS, name);
}

export const PRESET_NAMES = Object.keys(PRESETS).filter(isPreset);

/** Ray traced, so slower than the rest, and never see-through. */
export const TRACED: readonly Preset[] = ["pixel-word"];
