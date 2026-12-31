/** What each preset is for, so an agent can choose without rendering all of them. */
export const PRESETS = {
  headline:
    "Dark, glowing embers. The camera starts close, whips from line to line, then pulls back as one *phrase* is struck. Openers, section titles, claims.",
  "big-number":
    "Blue glass, app windows drifting in depth. One number rolling up to its exact value, with a label. A single result or statistic.",
  "bar-chart":
    "Bright white studio. Bars growing to exact values with one in the accent colour. Comparing up to 12 amounts, 8 in vertical.",
  highlight:
    "Textured paper. A page of text with a highlighter running over the *marked words*. Quotes, documents, articles.",
  annotate:
    "Yellow halftone print. A picture with a red pen mark and a label on one spot. Screenshots, charts, maps, photos.",
  "code-card":
    "Green phosphor screen. A terminal where commands type themselves. Commands, config, short code.",
  "pixel-word":
    "3D voxel stage. A toy of glossy cubes is struck, bursts, and the rubble builds a word of up to 8 characters while the camera swings round. A punchline or intro.",
  "logo-3d":
    "3D mirror stage in amber light. A logo cut from an SVG into a thick solid, spinning in front of neon hoops. Openers, end cards.",
} as const;

export type Preset = keyof typeof PRESETS;

export function isPreset(name: string): name is Preset {
  return Object.hasOwn(PRESETS, name);
}

export const PRESET_NAMES = Object.keys(PRESETS).filter(isPreset);

/** Ray traced, so slower than the rest, and never see-through. */
export const TRACED: readonly Preset[] = ["pixel-word", "logo-3d"];
