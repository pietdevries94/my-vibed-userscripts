// WordArt's drawing, as makewordart.com draws it: the style's SVG at a 240px font, sized to the
// text plus 15%, drawn on a canvas, and warped column by column.
import type { Warp, WordArtStyle } from "./wordart-styles.ts";
import { columnShift, drawingSize, warpedSize } from "./wordart-geometry.ts";
import { wordArtStyleDefinition, wordArtSvg } from "./wordart-styles.ts";
import type { Size } from "./wordart-geometry.ts";

/** Canvas pixels per drawing pixel. */
const DRAWING_RATIO = 1;
/** Big enough that no heading's text wraps or clips while it is measured. */
const MEASURING_SIZE = 'width="6000" height="2000" viewBox="0 0 6000 2000"';

interface WordArtDrawing {
  canvas: HTMLCanvasElement;
  /** Canvas pixels per pixel of the 240px font. */
  pixelRatio: number;
}

/**
 * Each text's box in its style's SVG, measured as the browser lays it out. All in one layout:
 * on a page with much CSS, a layout per text after each change costs seconds. Each SVG sits in
 * a shadow root of its own, as its style element styles every SVG in the same root.
 */
function measureTexts(document: Document, markups: string[]): Size[] {
  const host = document.createElement("div");
  host.style.cssText = "position: fixed; left: -100000px; top: 0; visibility: hidden;";
  const roots = markups.map((markup) => {
    const box = document.createElement("div");
    const root = box.attachShadow({ mode: "closed" });
    root.innerHTML = markup.replace("<svg ", `<svg ${MEASURING_SIZE} `);
    host.append(box);
    return root;
  });
  document.documentElement.append(host);
  const sizes = roots.map((root) => ({
    height: root.querySelector("[data-wordart-height]")?.getBoundingClientRect().height ?? 0,
    width: root.querySelector("[data-wordart-width]")?.getBoundingClientRect().width ?? 0,
  }));
  host.remove();
  return sizes;
}

/** The SVG at the drawing's size, rendered at `pixelRatio` image pixels per drawing pixel. */
function sizedSvg(markup: string, drawing: Size, pixelRatio: number): string {
  return markup.replace(
    "<svg ",
    `<svg width="${drawing.width * pixelRatio}" height="${drawing.height * pixelRatio}" viewBox="0 0 ${drawing.width} ${drawing.height}" `,
  );
}

async function svgImage(document: Document, markup: string): Promise<HTMLImageElement> {
  const image = document.createElement("img");
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
  await image.decode();
  return image;
}

/** Draws each pixel column of the image as far down as the warp says. */
function drawWarped(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  look: { warp: Warp | undefined; lookRatio: number },
): void {
  if (!look.warp) {
    context.drawImage(image, 0, 0);
    return;
  }
  const { naturalHeight: height, naturalWidth: width } = image;
  for (let column = 0; column < width; column += 1) {
    const shift = columnShift(look.warp, column, { lookRatio: look.lookRatio, width });
    context.drawImage(image, column, 0, 1, height, column, shift, 1, height);
  }
}

interface WordArt {
  text: string;
  style: WordArtStyle;
}

/** What a WordArt takes to draw: its SVG, its size in drawing pixels, and its warp. */
interface WordArtPlan {
  markup: string;
  drawing: Size;
  look: { warp: Warp | undefined; lookRatio: number };
  /** The canvas, in canvas pixels: the drawing, with the arc's room for its rise. */
  canvas: Size;
}

/**
 * Each text planned in its style. Like makewordart.com, its warps and shadows follow the screen's
 * pixel ratio, so an arc rises half as far on a 2x screen as on a 1x one. It draws at one canvas
 * pixel per drawing pixel: the 240px font is already larger than any heading shows it, and a
 * canvas per screen pixel, on a 2x screen at twice the zoom, was a hundred megapixels a page.
 */
function planWordArts(document: Document, arts: WordArt[]): WordArtPlan[] {
  const lookRatio = document.defaultView?.devicePixelRatio ?? 1;
  const markups = arts.map(({ style, text }) => wordArtSvg(style, text, lookRatio));
  const sizes = measureTexts(document, markups);
  return arts.map(({ style }, index) => {
    const drawing = drawingSize(sizes[index] ?? { height: 0, width: 0 });
    const { warp } = wordArtStyleDefinition(style);
    const canvas = warpedSize(warp, drawing, lookRatio);
    return {
      canvas: { height: Math.ceil(canvas.height), width: Math.ceil(canvas.width) },
      drawing,
      look: { lookRatio, warp },
      markup: markups[index] ?? "",
    };
  });
}

function sizedCanvas(document: Document, plan: WordArtPlan): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = plan.canvas.width * DRAWING_RATIO;
  canvas.height = plan.canvas.height * DRAWING_RATIO;
  return canvas;
}

/** Draws the planned WordArt on its canvas. */
async function paintWordArt(
  document: Document,
  plan: WordArtPlan,
  canvas: HTMLCanvasElement,
): Promise<void> {
  const image = await svgImage(document, sizedSvg(plan.markup, plan.drawing, DRAWING_RATIO));
  const context = canvas.getContext("2d");
  if (context) {
    drawWarped(context, image, plan.look);
  }
}

/** Each text drawn in its style, on a canvas of its own. */
async function drawWordArts(document: Document, arts: WordArt[]): Promise<WordArtDrawing[]> {
  return Promise.all(
    planWordArts(document, arts).map(async (plan) => {
      const canvas = sizedCanvas(document, plan);
      await paintWordArt(document, plan, canvas);
      return { canvas, pixelRatio: DRAWING_RATIO };
    }),
  );
}

async function drawWordArt(document: Document, art: WordArt): Promise<WordArtDrawing> {
  const [drawing] = await drawWordArts(document, [art]);
  return drawing ?? { canvas: document.createElement("canvas"), pixelRatio: 1 };
}

export type { WordArt, WordArtDrawing, WordArtPlan };
export { DRAWING_RATIO, drawWordArt, drawWordArts, paintWordArt, planWordArts, sizedCanvas };
