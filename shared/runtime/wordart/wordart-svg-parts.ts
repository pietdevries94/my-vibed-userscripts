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

const KERNEL_ORDER = 8;

/** A kernel with ones on the diagonal, or on the anti-diagonal: it smears a shape along that line. */
function lineKernel(direction: "diagonal" | "anti-diagonal"): string {
  const cells: number[] = [];
  for (let row = 0; row < KERNEL_ORDER; row += 1) {
    for (let column = 0; column < KERNEL_ORDER; column += 1) {
      const onLine = direction === "diagonal" ? column === row : column === KERNEL_ORDER - 1 - row;
      cells.push(onLine ? 1 : 0);
    }
  }
  return cells.join(" ");
}

/**
 * A filter that stacks copies of the text's shape, smeared along a diagonal, in one colour,
 * under the text: the extruded look. `offsets` lists each copy's "dx dy", comma separated.
 */
function extrusionFilter(extrusion: {
  id: string;
  color: string;
  kernel: "diagonal" | "anti-diagonal";
  offsets: string;
}): string {
  const kernel = lineKernel(extrusion.kernel);
  const layers: string[] = [];
  const coloured: string[] = [];
  const merged: string[] = [];
  for (const [index, offset] of extrusion.offsets.split(",").entries()) {
    const [dx, dy] = offset.trim().split(" ");
    layers.push(
      `<feConvolveMatrix order="${KERNEL_ORDER},${KERNEL_ORDER}" divisor="1" kernelMatrix="${kernel}" in="SourceAlpha" result="bevel${index}"/>` +
        `<feOffset dx="${dx}" dy="${dy}" in="bevel${index}" result="offset${index}"/>`,
    );
    coloured.push(
      `<feComposite in="colour" in2="offset${index}" operator="in" result="offset${index}"/>`,
    );
    merged.push(`<feMergeNode in="offset${index}"/>`);
  }
  return (
    `<filter id="${extrusion.id}"><feFlood flood-color="${extrusion.color}" result="colour"/>` +
    `${layers.join("")}${coloured.join("")}` +
    `<feMerge>${merged.join("")}<feMergeNode in="SourceGraphic"/></feMerge></filter>`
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
  linearGradient,
  styleSvg,
};
