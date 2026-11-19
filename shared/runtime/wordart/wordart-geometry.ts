// The sizes and warps of a WordArt drawing. Sizes are in the pixels of its 240px font; warps
// work in image pixels, as makewordart.com warps them.
import type { Warp } from "./wordart-styles.ts";

/** How far the arc lifts the middle of the text over its ends. */
const ARC_RISE = 100;
/** The padding around the text's box, as a factor. */
const PADDING_FACTOR = 1.15;

interface Size {
  width: number;
  height: number;
}

/** The drawing's size from the text's box: 15% bigger, rounded up. */
function drawingSize(textBox: Size): Size {
  return {
    height: Math.ceil(textBox.height * PADDING_FACTOR),
    width: Math.ceil(textBox.width * PADDING_FACTOR),
  };
}

/**
 * The canvas the warp draws on, in drawing pixels: the arc needs room for its rise, which the
 * site measures in screen pixels, so it is `lookRatio` times smaller in drawing pixels.
 */
function warpedSize(warp: Warp | undefined, drawing: Size, lookRatio = 1): Size {
  return warp === "arc" ? { ...drawing, height: drawing.height + ARC_RISE / lookRatio } : drawing;
}

const BLUES_AMPLITUDE = 15;
const BLUES_WAVELENGTH = 60;
const AQUA_AMPLITUDE = 30;
const AQUA_WAVES = 8;
const DEGREES_PER_HALF_TURN = 180;

/** How far down each warp draws screen column `column` of an image `width` screen pixels wide. */
const COLUMN_SHIFTS: Record<Warp, (column: number, width: number) => number> = {
  "aqua-wave": (column, width) => AQUA_AMPLITUDE * Math.cos(column / (width / AQUA_WAVES)),
  /** A parabola through both ends and, ARC_RISE higher, the middle. */
  arc: (column, width) => {
    const ratio = column / width;
    return ARC_RISE * (2 * ratio - 1) ** 2;
  },
  "blues-wave": (column) => BLUES_AMPLITUDE * Math.cos(column / BLUES_WAVELENGTH),
};

/**
 * How far down the warp draws drawing column `column` of a drawing `drawing.width` wide, in drawing
 * pixels. The site warps in screen pixels: `lookRatio` screen pixels per drawing pixel.
 */
function columnShift(
  warp: Warp,
  column: number,
  drawing: { width: number; lookRatio?: number },
): number {
  const lookRatio = drawing.lookRatio ?? 1;
  return COLUMN_SHIFTS[warp](column * lookRatio, drawing.width * lookRatio) / lookRatio;
}

/** The box a drawing fills once slanted by `skewY` degrees. */
function slantedSize(size: Size, skewY: number): Size {
  return {
    height:
      size.height + size.width * Math.abs(Math.tan((skewY * Math.PI) / DEGREES_PER_HALF_TURN)),
    width: size.width,
  };
}

export type { Size };
export { columnShift, drawingSize, slantedSize, warpedSize };
