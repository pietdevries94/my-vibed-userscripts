// The parts the WordArt styles build their SVG from: fonts, the text's placeholder,
// gradients, the extruded shadow and the marble fill.

const IMPACT =
  "'Impact', Impact, Haettenschweiler, 'Franklin Gothic Bold', Charcoal, 'Helvetica Inserat', 'Bitstream Vera Sans Bold', 'Arial Black', 'sans serif'";
const ARIAL_NARROW = "'Arial Narrow', Arial, 'Helvetica Neue', Helvetica, sans-serif";
const ARIAL = "Arial, 'Helvetica Neue', Helvetica, sans-serif";
const TIMES = "TimesNewRoman, 'Times New Roman', Times, Baskerville, Georgia, serif";
const ARIAL_BLACK = "'Arial Black', \"Arial Bold\", Arial, Helvetica, Gadget, sans-serif";

/** The placeholder each style's SVG has for the text. */
const TEXT_PLACEHOLDER = "\u0000TEXT\u0000";
/** Marks the element whose box sets the drawing's width. */
const WIDTH_MARKER = 'data-wordart-width=""';
/** Marks the element whose box sets the drawing's height. */
const HEIGHT_MARKER = 'data-wordart-height=""';
const CENTRED = 'text-anchor="middle" dominant-baseline="middle"';
const VERTICAL_GRADIENT = 'x1="0%" y1="0%" x2="0" y2="100%"';

/**
 * The site, makewordart.com, smears each copy of the shape with an 8 by 8 kernel of ones on a
 * diagonal, centred on cell 4. Chrome runs it in device pixels: a copy covers every device
 * pixel step from -3 to 4 along the diagonal, so on a 2x screen a copy spans 4 CSS px and
 * steps show between copies 8 px apart.
 */
const SMEAR_STEPS = { from: -3, to: 4 };

type ExtrusionKernel = "diagonal" | "anti-diagonal";
type Direction = [across: number, down: number];

function offsetPrimitive(source: string, offset: Direction, result: string): string {
  return `<feOffset in="${source}" dx="${offset[0]}" dy="${offset[1]}" result="${result}"/>`;
}

function mergePrimitive(first: string, second: string, result: string): string {
  return `<feMerge result="${result}"><feMergeNode in="${first}"/><feMergeNode in="${second}"/></feMerge>`;
}

/**
 * Filter primitives whose result, "smear", is the shape shifted by every device pixel step of
 * the smear along `direction`: by doubling, each round covers twice the steps, and the last
 * round covers the rest, overlapping.
 */
function smearPrimitives([across, down]: Direction, pixelRatio: number): string {
  const [unit, count] = [1 / pixelRatio, SMEAR_STEPS.to - SMEAR_STEPS.from + 1];
  const start = SMEAR_STEPS.from * unit;
  const primitives = [offsetPrimitive("SourceAlpha", [start * across, start * down], "smear0")];
  let [covered, index] = [1, 0];
  while (covered < count) {
    const steps = Math.min(covered, count - covered);
    primitives.push(
      offsetPrimitive(
        `smear${index}`,
        [steps * unit * across, steps * unit * down],
        `step${index}`,
      ),
      mergePrimitive(`smear${index}`, `step${index}`, `smear${index + 1}`),
    );
    covered += steps;
    index += 1;
  }
  return `${primitives.join("")}<feMerge result="smear"><feMergeNode in="smear${index}"/></feMerge>`;
}

/** Where a filter's smear goes, by kernel, filled in by `fillSmears` for the pixel ratio. */
function smearPlaceholder(kernel: ExtrusionKernel): string {
  return `<!--smear ${kernel}-->`;
}

const KERNEL_DIRECTIONS: Record<ExtrusionKernel, Direction> = {
  "anti-diagonal": [-1, 1],
  diagonal: [1, 1],
};

/** The SVG with each extrusion's smear made for the screen's pixel ratio. */
function fillSmears(svg: string, pixelRatio: number): string {
  return svg
    .replaceAll(
      smearPlaceholder("diagonal"),
      smearPrimitives(KERNEL_DIRECTIONS.diagonal, pixelRatio),
    )
    .replaceAll(
      smearPlaceholder("anti-diagonal"),
      smearPrimitives(KERNEL_DIRECTIONS["anti-diagonal"], pixelRatio),
    );
}

/**
 * The extruded look: a filter that lays copies of the text's shape, smeared along a diagonal
 * and in one colour, under the text. `offsets` are the site's copies as "dx dy", comma
 * separated. The smear is made once and offset per copy: the site's convolution per copy is
 * too slow to paint for a page of headings.
 */
function extrusionFilter(extrusion: {
  id: string;
  color: string;
  kernel: ExtrusionKernel;
  offsets: string;
}): string {
  const copies = extrusion.offsets.split(",").map((offset, index) => {
    const [dx = "0", dy = "0"] = offset.trim().split(" ");
    return offsetPrimitive("smear", [Number(dx), Number(dy)], `copy${index}`);
  });
  const copyNodes = copies.map((_copy, index) => `<feMergeNode in="copy${index}"/>`);
  return (
    `<filter id="${extrusion.id}"><feFlood flood-color="${extrusion.color}" result="colour"/>` +
    `${smearPlaceholder(extrusion.kernel)}${copies.join("")}<feMerge result="copies">${copyNodes.join("")}</feMerge>` +
    `<feComposite in="colour" in2="copies" operator="in" result="extrusion"/>` +
    `<feMerge><feMergeNode in="extrusion"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`
  );
}

function linearGradient(
  id: string,
  vector: string,
  stops: [offset: string, colour: string][],
): string {
  const stopTags = stops.map(
    ([offset, colour]) => `<stop offset="${offset}" stop-color="${colour}"/>`,
  );
  return `<linearGradient id="${id}" ${vector}>${stopTags.join("")}</linearGradient>`;
}

/** Dark green marble with pale veins, tiled every 128px like makewordart.com's photo. */
const MARBLE_PATTERN =
  '<filter id="marbleNoise" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">' +
  '<feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="4" seed="7" stitchTiles="stitch" result="cloud"/>' +
  '<feTurbulence type="turbulence" baseFrequency="0.03 0.06" numOctaves="4" seed="3" stitchTiles="stitch" result="vein"/>' +
  '<feColorMatrix in="cloud" type="matrix" values="0 0 0 0 0.08  0.16 0 0 0 0.19  0.06 0 0 0 0.12  0 0 0 0 1" result="base"/>' +
  '<feColorMatrix in="vein" type="matrix" values="0 0 0 0 0.4  0 0 0 0 0.6  0 0 0 0 0.45  -5 0 0 0 0.75" result="veins"/>' +
  '<feMerge><feMergeNode in="base"/><feMergeNode in="veins"/></feMerge></filter>' +
  '<pattern id="marblePattern" patternUnits="userSpaceOnUse" width="128" height="128">' +
  '<rect width="128" height="128" fill="#20502e" filter="url(#marbleNoise)"/></pattern>';

/** A style's whole SVG, with its font at 240px. Its size is set when it is drawn. */
function styleSvg(style: {
  space: "default" | "preserve";
  css: string;
  defs?: string;
  body: string;
}): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" version="1.1" xml:space="${style.space}" shape-rendering="optimizeSpeed">` +
    `<defs><style>svg { ${style.css} font-size: 240px; }</style>${style.defs ?? ""}</defs>` +
    `${style.body}</svg>`
  );
}

export {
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
};
