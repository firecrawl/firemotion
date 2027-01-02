/** What each preset is for, so an agent can choose without rendering all of them. */
export const PRESETS = {
  "bar-chart":
    "Bright white studio. The camera reads the title, climbs with the winning bar as it overshoots and settles, then the others dim. One bar in the accent colour. Comparing up to 12 amounts, 8 in vertical.",
  highlight:
    "Textured paper. The camera rests on each line while a highlighter crosses the *marked words*, then shows the whole page. Quotes, documents, articles.",
  annotate:
    "Your picture, looked at closely. The camera jumps between one to four details, a yellow pen circles, boxes, underlines or points at each and a taped note names it, then it draws back to show them all. Photos, screenshots, maps, articles.",
  drop: "Flat, grainy cut-outs on teal. An alarm clock, a mug of coffee or a light bulb falls, hits the floor and loses a part; a few hand-cut words drop in after it. Something went wrong, a deadline, an idea, a playful title.",
  collage:
    "Paper documentary look, two shots. A photo is ripped into tinted pieces and pasted back together beside a title on yellow strips; the camera whips across to a printed page: thin serif with a heavy italic, yellow disc, red pencil, the photo as an engraving and an old-print object. A person, product or place the video is about; chapter openers.",
  "fold-type":
    "Solid colour, heavy capitals in 3D. Phrases swing open like doors on two walls that meet at a corner, the camera whips round to face each, then backs off to show the whole corner. Openers, claims, a line of voice-over. Two to eight short phrases split by /.",
  dots: "Light printed paper, typewriter words and one orange dot. The dot breaks into a grid, each letter typed lights one up, they drop in a heap, leap up as a web of links, then the dot swallows the page and the last line stands in a night sky of flat discs. How something small becomes huge: data, networks, growth, a product's story. Two to four short lines split by /.",
  dither: "Chunky dithered pixels in three flat colours, like an old computer game's title screen. A phrase rushes at you through a swarm, one rises with the sun over water, one lands on a chequered floor, and the last slams down over pixel flames. Loud openers, game and launch titles, music, a dare. Two to four phrases of one to three words split by /.",
  glow: "Near-black with soft light. Words come out of a blur one by one while a warm-to-violet gradient runs through the letters and leaves them white; a glowing sun rises under the last line, then shrinks into a button and a cursor presses it. Calm and premium: product launches, apps, a call to action. One to three lines split by /, and a button.",
  "cut-type":
    "Charcoal and chalk, two tones, paper grain. Each short phrase is set in a wildly different size and way: cropped giant letters, a slab, a tiny serif, leaning steps; the last slams onto a tilted block. A quote, a hook, a line of voice-over. Up to 7 phrases split by /.",
  "rolling-letters":
    "Flat candy colours. Chunky letters roll and tumble in along the floor, then a ball bounces over them and lands as the full stop, and every colour flips. One word of 3 to 10 letters: a name, a launch, a playful title.",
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

/** Music that suits each look and leaves room for its sounds, used when the caller doesn't ask for any. */
export const MUSIC: Record<Preset, string> = {
  "bar-chart":
    "bright, light electronic underscore: muted plucks that climb gently, small and dry, ends cleanly on one plucked note",
  highlight:
    "quiet, thoughtful underscore: felt piano and a soft bowed string, intimate and sparse, ends cleanly on one soft note",
  annotate:
    "curious investigative underscore: muted upright bass and light brushed percussion, sparse, ends cleanly on one note",
  drop: "dry, playful comedy underscore: pizzicato strings and muted double bass, small and light, ends cleanly on one soft plucked note",
  collage:
    "documentary underscore: muted upright bass, brushed drums and a vibraphone, curious and sparse, ends cleanly on one note",
  "fold-type":
    "driving, confident electronic beat: punchy kick, tight claps and a round bass, sparse, ends cleanly on one hard hit",
  dots: "curious, minimal electronic underscore: soft plucked mallets over a low warm pad that opens out, sparse, ends cleanly on one soft note",
  dither: "fast, gritty 8-bit and breakbeat: crunchy square-wave bass, hard snare, sparse, ends cleanly on one big hit",
  glow: "warm, airy electronic underscore: soft analog pad, muted pulse and a gentle sub, hopeful, ends cleanly on one glowing chord",
  "cut-type":
    "tense, minimal trailer underscore: dry kick, ticking hi-hat and a low synth drone, cut tight, ends cleanly on one hard hit",
  "rolling-letters":
    "bouncy, sunny toy-box tune: marimba, hand claps and a round bass, light and sparse, ends cleanly on one bright note",
  "pixel-word":
    "playful retro game underscore: soft chiptune arpeggio with a round bass, light and sparse, ends cleanly on one note",
};
