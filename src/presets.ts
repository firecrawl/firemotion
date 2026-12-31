/** What each preset is for, so an agent can choose without rendering all of them. */
export const PRESETS = {
  headline:
    "A headline that arrives word by word, with one *phrase* set apart. Openers, section titles, claims.",
  "big-number":
    "One number rolling up to its exact value, with a label. A single result or statistic.",
  "bar-chart":
    "Bars growing to exact values with one in the accent colour. Comparing up to 12 amounts, 8 in vertical.",
  highlight:
    "A page of text with a highlighter running over the *marked words*. Quotes, documents, articles.",
  annotate: "A picture with a pen mark and a label on one spot. Screenshots, charts, maps, photos.",
  "code-card": "A terminal window where commands type themselves. Commands, config, short code.",
  "pixel-word":
    "A pixel shape bursts and its rubble builds a word of up to 8 characters. A punchline or intro.",
  "dot-wave":
    "A field of dots with a wave crossing it, looping without a jump. Backgrounds, holding screens.",
  "screen-3d":
    "A screenshot on a 3D monitor, phone or panel that turns. Product shots. Seconds to minutes to render.",
  "logo-3d":
    "A logo cut from an SVG into a thick 3D solid that turns. Openers, end cards. Seconds to minutes to render.",
} as const;

export type Preset = keyof typeof PRESETS;

export function isPreset(name: string): name is Preset {
  return Object.hasOwn(PRESETS, name);
}

export const PRESET_NAMES = Object.keys(PRESETS).filter(isPreset);
