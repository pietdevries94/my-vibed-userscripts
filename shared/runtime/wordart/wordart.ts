// Shows an element's text as WordArt, drawn the way makewordart.com draws it: the style's SVG
// at a 240px font, sized to the text plus 15%, drawn on a canvas, warped column by column,
// then slanted. The element keeps its text for screen readers, search and copy.
import type { Warp, WordArtStyle } from "./wordart-styles.ts";
import { columnShift, drawingSize, slantedSize, warpedSize } from "./wordart-geometry.ts";
import { wordArtStyleDefinition, wordArtSvg } from "./wordart-styles.ts";
import type { Size } from "./wordart-geometry.ts";

/** One em of the element is the 240px font size of the drawing. */
const FONT_SIZE = 240;
const PERCENT = 100;
const HIDDEN_TEXT_CLASS = "wordart-text";
/** Big enough that no heading's text wraps or clips while it is measured. */
const MEASURING_SIZE = 'width="6000" height="2000" viewBox="0 0 6000 2000"';
const VISUALLY_HIDDEN = [
  ["position", "absolute"],
  ["clip-path", "inset(50%)"],
  ["overflow", "hidden"],
  ["width", "1px"],
  ["height", "1px"],
  ["margin", "-1px"],
  ["padding", "0"],
  ["border", "0"],
  ["white-space", "nowrap"],
];

interface WordArtDrawing {
  canvas: HTMLCanvasElement;
  /** Canvas pixels per pixel of the 240px font. */
  pixelRatio: number;
}

/** The text's box in the style's SVG, measured as the browser lays it out. */
function measureText(document: Document, markup: string): Size {
  const host = document.createElement("div");
  host.style.cssText = "position: fixed; left: -100000px; top: 0; visibility: hidden;";
  const root = host.attachShadow({ mode: "closed" });
  root.innerHTML = markup.replace("<svg ", `<svg ${MEASURING_SIZE} `);
  document.documentElement.append(host);
  const width = root.querySelector("[data-wordart-width]")?.getBoundingClientRect().width ?? 0;
  const height = root.querySelector("[data-wordart-height]")?.getBoundingClientRect().height ?? 0;
  host.remove();
  return { height, width };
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
  warp: Warp | undefined,
): void {
  if (!warp) {
    context.drawImage(image, 0, 0);
    return;
  }
  const { naturalHeight: height, naturalWidth: width } = image;
  for (let column = 0; column < width; column += 1) {
    const shift = columnShift(warp, column, width);
    context.drawImage(image, column, 0, 1, height, column, shift, 1, height);
  }
}

/** The image warped on a canvas the warp's size. */
function warpedCanvas(
  document: Document,
  image: HTMLImageElement,
  warp: Warp | undefined,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  Object.assign(
    canvas,
    warpedSize(warp, { height: image.naturalHeight, width: image.naturalWidth }),
  );
  const context = canvas.getContext("2d");
  if (context) {
    drawWarped(context, image, warp);
  }
  return canvas;
}

/**
 * The text drawn in the style. Like makewordart.com, it draws at the screen's pixel ratio
 * and warps in those pixels, so an arc rises half as far on a 2x screen as on a 1x one.
 */
async function drawWordArt(
  document: Document,
  art: { text: string; style: WordArtStyle },
): Promise<WordArtDrawing> {
  const pixelRatio = document.defaultView?.devicePixelRatio ?? 1;
  const markup = wordArtSvg(art.style, art.text);
  const drawing = drawingSize(measureText(document, markup));
  const image = await svgImage(document, sizedSvg(markup, drawing, pixelRatio));
  const canvas = warpedCanvas(document, image, wordArtStyleDefinition(art.style).warp);
  return { canvas, pixelRatio };
}

/** The innermost element that holds all of the element's content, such as a heading's link. */
function contentHolder(element: HTMLElement): HTMLElement {
  let holder = element;
  while (
    holder.firstElementChild instanceof HTMLElement &&
    [...holder.childNodes].every(
      (node) => node === holder.firstElementChild || node.textContent?.trim() === "",
    )
  ) {
    holder = holder.firstElementChild;
  }
  return holder;
}

function percentOf(part: number, whole: number): string {
  return `${(part / whole) * PERCENT}%`;
}

/**
 * The drawing in a box the size of its slanted shape, one em per 240px, shrunk to fit its
 * container. The canvas sits in a shadow root, so the page's CSS cannot reach it.
 */
function wordArtBox(document: Document, art: WordArtDrawing, skewY: number): HTMLElement {
  const { canvas, pixelRatio } = art;
  const drawn = { height: canvas.height / pixelRatio, width: canvas.width / pixelRatio };
  const box = slantedSize(drawn, skewY);
  const host = document.createElement("span");
  host.setAttribute("aria-hidden", "true");
  host.style.cssText =
    `display: inline-block; position: relative; vertical-align: middle;` +
    `width: ${box.width / FONT_SIZE}em; max-width: 100%; aspect-ratio: ${box.width} / ${box.height};`;
  canvas.style.cssText =
    `position: absolute; display: block; left: 0; width: 100%;` +
    `top: ${percentOf((box.height - drawn.height) / 2, box.height)};` +
    `height: ${percentOf(drawn.height, box.height)}; transform: skewY(${skewY}deg);`;
  host.attachShadow({ mode: "open" }).append(canvas);
  return host;
}

/** Moves the holder's content into a visually hidden span, so it is still read out. */
function wrapInHiddenSpan(holder: HTMLElement): HTMLElement {
  const content = holder.ownerDocument.createElement("span");
  content.className = HIDDEN_TEXT_CLASS;
  content.append(...holder.childNodes);
  for (const [property, value] of VISUALLY_HIDDEN) {
    content.style.setProperty(property, value, "important");
  }
  return content;
}

/**
 * Shows the element's text as WordArt in the style. Its own content stays, visually hidden,
 * so links keep working and the text is still read out. Does nothing on a second call.
 */
async function showAsWordArt(element: HTMLElement, style: WordArtStyle): Promise<void> {
  const text = element.textContent?.replaceAll(/\s+/gu, " ").trim() ?? "";
  if (element.dataset.wordart !== undefined || text === "") {
    return;
  }
  element.dataset.wordart = style;
  const document = element.ownerDocument;
  const art = await drawWordArt(document, { style, text });
  const holder = contentHolder(element);
  const skewY = wordArtStyleDefinition(style).skewY ?? 0;
  holder.append(wrapInHiddenSpan(holder), wordArtBox(document, art, skewY));
}

export type { WordArtDrawing };
export { drawWordArt, showAsWordArt };
