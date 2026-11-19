// The 15 WordArt styles of makewordart.com's gallery, as SVG at a 240px font size.
// Each matches that site's style: font, letter spacing, fills, gradients, extruded shadows,
// the column warp of Blues, Arc and Aqua, and the slant of the styles that have one.
// The one difference: the marble fill is a noise texture drawn here, not the site's photo.

import {
  ARIAL,
  ARIAL_BLACK,
  ARIAL_NARROW,
  CENTRED,
  HEIGHT_MARKER,
  IMPACT,
  MARBLE_PATTERN,
  TEXT_PLACEHOLDER,
  TIMES,
  VERTICAL_GRADIENT,
  WIDTH_MARKER,
  extrusionFilter,
  fillSmears,
  linearGradient,
  styleSvg,
} from "./wordart-svg-parts.ts";

type WordArtStyle =
  | "blues"
  | "rainbow"
  | "superhero"
  | "outline"
  | "arc"
  | "sunset"
  | "horizon"
  | "purple"
  | "green-marble"
  | "marble-slab"
  | "gray-block"
  | "up"
  | "red-blue"
  | "aqua"
  | "italic-outline";

/** Shifts each pixel column down, after the SVG is drawn. */
type Warp = "arc" | "blues-wave" | "aqua-wave";

interface WordArtStyleDefinition {
  /** The SVG without its size, with TEXT_PLACEHOLDER where the text goes. */
  svg: string;
  warp?: Warp;
  /** Degrees, as the site's canvas slants the drawn image. */
  skewY?: number;
}

const WORD_ART_STYLES: readonly WordArtStyle[] = [
  "blues",
  "rainbow",
  "superhero",
  "outline",
  "arc",
  "sunset",
  "horizon",
  "purple",
  "green-marble",
  "marble-slab",
  "gray-block",
  "up",
  "red-blue",
  "aqua",
  "italic-outline",
];

const DEFINITIONS: Record<WordArtStyle, WordArtStyleDefinition> = {
  aqua: {
    svg: styleSvg({
      body: `<g><text ${WIDTH_MARKER} ${HEIGHT_MARKER} fill="url(#aquaGradient)" ${CENTRED} dx="50%" dy="50%">${TEXT_PLACEHOLDER}</text></g>`,
      css: `font-family: ${TIMES}; letter-spacing: -0.05em;`,
      defs: linearGradient("aquaGradient", 'x1="0%" y1="0%" x2="0%" y2="100%"', [
        ["0%", "#7d86ff"],
        ["100%", "#008994"],
      ]),
      space: "default",
    }),
    warp: "aqua-wave",
  },
  arc: {
    svg: styleSvg({
      body: `<text ${WIDTH_MARKER} ${HEIGHT_MARKER} dy="50%" dx="50%" ${CENTRED} fill="#000000">${TEXT_PLACEHOLDER}</text>`,
      css: `font-family: ${ARIAL}; font-weight: bold; letter-spacing: -0.075em;`,
      space: "default",
    }),
    warp: "arc",
  },
  blues: {
    svg: styleSvg({
      body:
        `<g><text transform="translate(15 -15)" dy="50%" dx="50%" ${CENTRED} fill="#00a" stroke="#00a">${TEXT_PLACEHOLDER}</text>` +
        `<text ${WIDTH_MARKER} ${HEIGHT_MARKER} dy="50%" dx="50%" ${CENTRED} fill="#39c9fe" stroke="#00a">${TEXT_PLACEHOLDER}</text>` +
        `<text dy="50%" dx="50%" ${CENTRED} fill="transparent" stroke="#00a">${TEXT_PLACEHOLDER}</text></g>`,
      css: `font-family: ${IMPACT}; color: #39c9fe; fill: #39c9fe; letter-spacing: -0.075em;`,
      space: "default",
    }),
    warp: "blues-wave",
  },
  "gray-block": {
    skewY: 15,
    svg: styleSvg({
      body: `<text ${WIDTH_MARKER} ${HEIGHT_MARKER} filter="url(#grayBlockShadow)" fill="url(#grayBlockGradient)" dx="50%" dy="50%" ${CENTRED}>${TEXT_PLACEHOLDER}</text>`,
      css: `font-family: ${IMPACT}; letter-spacing: -0.025em;`,
      defs:
        extrusionFilter({
          color: "#444435",
          id: "grayBlockShadow",
          kernel: "anti-diagonal",
          offsets: "-4 4, -8 8, -16 16, -24 24, -32 32",
        }) +
        linearGradient("grayBlockGradient", 'x1="-50%" y1="-50%" x2="150%" y2="-50%"', [
          ["0%", "#606060"],
          ["50%", "#ffffff"],
          ["100%", "#606060"],
        ]),
      space: "preserve",
    }),
  },
  "green-marble": {
    svg: styleSvg({
      body:
        `<g><text ${WIDTH_MARKER} ${HEIGHT_MARKER} font-size="1.46em" transform="translate(0, -130)" fill="rgba(178, 202, 189, 0.7)" dx="50%" dy="75%" ${CENTRED}>${TEXT_PLACEHOLDER}</text>` +
        `<text fill="url(#marblePattern) #20502e" dx="50%" dy="75%" ${CENTRED}>${TEXT_PLACEHOLDER}</text></g>`,
      css: `font-family: ${TIMES}; font-weight: 400; letter-spacing: -0.05em;`,
      defs: MARBLE_PATTERN,
      space: "preserve",
    }),
  },
  horizon: {
    svg: styleSvg({
      body: `<text ${WIDTH_MARKER} ${HEIGHT_MARKER} fill="url(#horizonGradient)" filter="url(#horizonShadow)" dy="50%" dx="50%" ${CENTRED}>${TEXT_PLACEHOLDER}</text>`,
      css: `font-family: ${ARIAL_BLACK}; font-weight: bold; letter-spacing: -0.05em;`,
      defs:
        linearGradient("horizonGradient", 'x1="0" y1="0" x2="0" y2="100%"', [
          ["0%", "#a8b9d0"],
          ["13%", "#7b9abe"],
          ["50%", "#ffffff"],
          ["56%", "#9a473f"],
          ["100%", "#ffffff"],
        ]) +
        extrusionFilter({
          color: "#120a0c",
          id: "horizonShadow",
          kernel: "diagonal",
          offsets: "4 4, 8 8, 16 16, 24 24, 32 32, 40 40",
        }),
      space: "default",
    }),
  },
  "italic-outline": {
    svg: styleSvg({
      body:
        `<g><text fill="#6D6D6D" transform="translate(5 5) skewX(-15)" dy="50%" dx="50%" ${CENTRED}>${TEXT_PLACEHOLDER}</text>` +
        `<text ${WIDTH_MARKER} ${HEIGHT_MARKER} transform="skewX(-15)" fill="#ffffff" dy="50%" dx="50%" stroke="#000000" stroke-width="0.02em" ${CENTRED}>${TEXT_PLACEHOLDER}</text></g>`,
      css: `font-family: ${ARIAL_NARROW}; font-weight: bold; letter-spacing: -0.015em;`,
      space: "default",
    }),
  },
  "marble-slab": {
    skewY: -15,
    svg: styleSvg({
      body: `<text ${WIDTH_MARKER} ${HEIGHT_MARKER} filter="url(#marbleSlabShadow)" fill="url(#marblePattern)" dx="50%" dy="50%" ${CENTRED}>${TEXT_PLACEHOLDER}</text>`,
      css: `font-family: ${ARIAL_NARROW}; font-weight: bold; letter-spacing: -0.025em;`,
      defs:
        extrusionFilter({
          color: "#112600",
          id: "marbleSlabShadow",
          kernel: "diagonal",
          offsets: "-4 -4, -8 -8, -16 -16, -24 -24",
        }) + MARBLE_PATTERN,
      space: "preserve",
    }),
  },
  outline: {
    svg: styleSvg({
      body: `<g><text ${WIDTH_MARKER} ${HEIGHT_MARKER} fill="#ffffff" dy="50%" dx="50%" stroke="#000000" stroke-width="0.02em" ${CENTRED}>${TEXT_PLACEHOLDER}</text></g>`,
      css: `font-family: ${ARIAL_NARROW}; font-weight: bold; letter-spacing: -0.015em;`,
      space: "default",
    }),
  },
  purple: {
    skewY: -15,
    svg: styleSvg({
      body:
        `<g><text transform="translate(10 10)" fill="#828DFB" dx="50%" dy="50%" ${CENTRED}>${TEXT_PLACEHOLDER}</text>` +
        `<text ${WIDTH_MARKER} ${HEIGHT_MARKER} fill="url(#purpleGradient)" dx="50%" dy="50%" stroke="#B28FFD" ${CENTRED}>${TEXT_PLACEHOLDER}</text></g>`,
      css: `font-family: ${IMPACT}; letter-spacing: -0.025em;`,
      defs: linearGradient("purpleGradient", VERTICAL_GRADIENT, [
        ["0%", "#4222be"],
        ["73%", "#a62cc1"],
      ]),
      space: "preserve",
    }),
  },
  rainbow: {
    svg: styleSvg({
      body:
        `<g><text ${WIDTH_MARKER} fill="rgba(50, 50, 50, 0.3)" transform="skewX(60) scale(1, 0.5) translate(-382, 220)" dx="50%" dy="50%" ${CENTRED}>${TEXT_PLACEHOLDER}</text>` +
        `<text ${HEIGHT_MARKER} fill="url(#rainbowGradient)" dx="50%" dy="50%" ${CENTRED}>${TEXT_PLACEHOLDER}</text></g>`,
      css: `font-family: ${ARIAL_NARROW}; font-weight: bold; letter-spacing: -0.05em;`,
      defs: linearGradient("rainbowGradient", 'x1="0%" y1="0%" x2="100%" y2="0"', [
        ["0%", "rgb(176, 9, 151)"],
        ["10%", "rgb(227, 33, 107)"],
        ["25%", "rgb(249, 96, 30)"],
        ["40%", "rgb(255, 180, 18)"],
        ["50%", "rgb(255, 216, 45)"],
        ["61%", "rgb(185, 221, 23)"],
        ["75%", "rgb(65, 160, 60)"],
        ["90%", "rgb(19, 54, 180)"],
        ["100%", "rgb(116, 27, 157)"],
      ]),
      space: "preserve",
    }),
  },
  "red-blue": {
    svg: styleSvg({
      body:
        `<g><text fill="#771515" transform="translate(10 10)" dy="50%" dx="50%" ${CENTRED}>${TEXT_PLACEHOLDER}</text>` +
        `<text ${WIDTH_MARKER} ${HEIGHT_MARKER} fill="#1657BD" stroke="#91C2FC" stroke-width="0.01em" dy="50%" dx="50%" ${CENTRED}>${TEXT_PLACEHOLDER}</text></g>`,
      css: `font-family: ${IMPACT}; color: #39c9fe; fill: #39c9fe; letter-spacing: -0.025em;`,
      space: "default",
    }),
  },
  sunset: {
    svg: styleSvg({
      body: `<text ${WIDTH_MARKER} ${HEIGHT_MARKER} filter="url(#sunsetShadow)" fill="url(#sunsetGradient)" dx="50%" dy="55%" ${CENTRED}>${TEXT_PLACEHOLDER}</text>`,
      css: `font-family: ${TIMES}; letter-spacing: -0.025em;`,
      defs:
        extrusionFilter({
          color: "#0D2F62",
          id: "sunsetShadow",
          kernel: "diagonal",
          offsets: "-4 -4, -8 -8",
        }) +
        linearGradient("sunsetGradient", VERTICAL_GRADIENT, [
          ["0%", "#fafacc"],
          ["100%", "#f3919b"],
        ]),
      space: "preserve",
    }),
  },
  superhero: {
    skewY: -15,
    svg: styleSvg({
      body: `<text ${WIDTH_MARKER} ${HEIGHT_MARKER} filter="url(#superheroShadow)" fill="url(#superheroGradient)" dx="50%" dy="50%" ${CENTRED}>${TEXT_PLACEHOLDER}</text>`,
      css: `font-family: ${IMPACT}; letter-spacing: -0.025em;`,
      defs:
        extrusionFilter({
          color: "#802700",
          id: "superheroShadow",
          kernel: "diagonal",
          offsets: "4 4, 8 8, 16 16, 24 24, 32 32, 40 40, 48 48",
        }) +
        linearGradient("superheroGradient", VERTICAL_GRADIENT, [
          ["0%", "#fdea00"],
          ["44%", "#fdcf00"],
          ["100%", "#fc2700"],
        ]),
      space: "preserve",
    }),
  },
  up: {
    skewY: -15,
    svg: styleSvg({
      body: `<text ${WIDTH_MARKER} ${HEIGHT_MARKER} fill="#000000" dy="50%" dx="50%" ${CENTRED}>${TEXT_PLACEHOLDER}</text>`,
      css: `font-family: ${ARIAL}; font-weight: bold; letter-spacing: -0.04em;`,
      space: "default",
    }),
  },
};

function escapeXml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/** The style's SVG with the text filled in, its extrusions made for the pixel ratio. */
function wordArtSvg(style: WordArtStyle, text: string, pixelRatio: number): string {
  return fillSmears(DEFINITIONS[style].svg, pixelRatio).replaceAll(
    TEXT_PLACEHOLDER,
    escapeXml(text),
  );
}

function wordArtStyleDefinition(style: WordArtStyle): WordArtStyleDefinition {
  return DEFINITIONS[style];
}

export type { Warp, WordArtStyle };
export { WORD_ART_STYLES, wordArtStyleDefinition, wordArtSvg };
