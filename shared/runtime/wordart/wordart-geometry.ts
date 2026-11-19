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

/** The canvas the warp draws on: the arc needs room for its rise. */
function warpedSize(warp: Warp | undefined, drawing: Size): Size {
  return warp === "arc" ? { ...drawing, height: drawing.height + ARC_RISE } : drawing;
}

const BLUES_AMPLITUDE = 15;
const BLUES_WAVELENGTH = 60;
const AQUA_AMPLITUDE = 30;
const AQUA_WAVES = 8;
const DEGREES_PER_HALF_TURN = 180;

/** How far down each warp draws pixel column `column` of an image `width` pixels wide, in pixels. */
const COLUMN_SHIFTS: Record<Warp, (column: number, width: number) => number> = {
  "aqua-wave": (column, width) => AQUA_AMPLITUDE * Math.cos(column / (width / AQUA_WAVES)),
  /** A parabola through both ends and, ARC_RISE higher, the middle. */
  arc: (column, width) => {
    const ratio = column / width;
    return ARC_RISE * (2 * ratio - 1) ** 2;
  },
  "blues-wave": (column) => BLUES_AMPLITUDE * Math.cos(column / BLUES_WAVELENGTH),
};

function columnShift(warp: Warp, column: number, width: number): number {
  return COLUMN_SHIFTS[warp](column, width);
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
