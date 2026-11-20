// Shows an element's text as WordArt, drawn the way makewordart.com draws it: the style's SVG
// at a 240px font, sized to the text plus 15%, drawn on a canvas, warped column by column,
// then slanted. The element keeps its text for screen readers, search and copy.
import { DRAWING_RATIO, paintWordArt, planWordArts, sizedCanvas } from "./wordart-drawing.ts";
import type { WordArtDrawing, WordArtPlan } from "./wordart-drawing.ts";
import type { WordArtStyle } from "./wordart-styles.ts";
import { slantedSize } from "./wordart-geometry.ts";
import { wordArtStyleDefinition } from "./wordart-styles.ts";

/** One em of the element is the 240px font size of the drawing. */
const FONT_SIZE = 240;
const PERCENT = 100;
const HIDDEN_TEXT_CLASS = "wordart-text";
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

interface WordArtEntry {
  element: HTMLElement;
  style: WordArtStyle;
}

/** How far ahead of the screen a WordArt is painted, so it is ready when scrolled to. */
const PAINT_AHEAD = "300% 0px";

type Paints = Map<Element, () => Promise<void>>;

/** Paints a box's canvas, once: a later call for the same box does nothing. */
function paintOnce(paints: Paints, target: Element): void {
  const paint = paints.get(target);
  paints.delete(target);
  void paint?.();
}

/** Paints the boxes left one at a time while the page is idle, so scrolling finds them painted. */
function paintRestWhenIdle(view: Window, paints: Paints, observer: IntersectionObserver): void {
  const paintNext = (): void => {
    const [next] = paints.keys();
    if (next !== undefined) {
      observer.unobserve(next);
      paintOnce(paints, next);
      view.requestIdleCallback(paintNext);
    }
  };
  view.requestIdleCallback(paintNext);
}

/**
 * Paints each canvas once it comes near the screen, then the rest while the page is idle: the
 * boxes take their room at once, and load costs only the ones in view.
 */
function paintWhenNear(document: Document, paints: Paints): void {
  const view = document.defaultView;
  if (view === null || view.IntersectionObserver === undefined) {
    for (const target of paints.keys()) {
      paintOnce(paints, target);
    }
    return;
  }
  const observer = new view.IntersectionObserver(
    (records) => {
      for (const record of records.filter(({ isIntersecting }) => isIntersecting)) {
        observer.unobserve(record.target);
        paintOnce(paints, record.target);
      }
    },
    { rootMargin: PAINT_AHEAD },
  );
  for (const target of paints.keys()) {
    observer.observe(target);
  }
  paintRestWhenIdle(view, paints, observer);
}

/** Puts one planned WordArt in its element, empty, and returns its box and how to paint it. */
function placeWordArt(
  { element, style }: WordArtEntry,
  plan: WordArtPlan,
): [Element, () => Promise<void>] {
  const document = element.ownerDocument;
  const canvas = sizedCanvas(document, plan);
  const box = wordArtBox(
    document,
    { canvas, pixelRatio: DRAWING_RATIO },
    wordArtStyleDefinition(style).skewY ?? 0,
  );
  const holder = contentHolder(element);
  holder.append(wrapInHiddenSpan(holder), box);
  return [box, async () => paintWordArt(document, plan, canvas)];
}

/** Puts each planned WordArt in its element, behind the element's own content, now visually hidden. */
function placeWordArts(entries: WordArtEntry[], plans: WordArtPlan[]): void {
  const paints: Paints = new Map(
    entries.flatMap((entry, index) => {
      const plan = plans[index];
      return plan === undefined ? [] : [placeWordArt(entry, plan)];
    }),
  );
  const [first] = entries;
  if (first !== undefined) {
    paintWhenNear(first.element.ownerDocument, paints);
  }
}

function textOf(element: HTMLElement): string {
  return element.textContent?.replaceAll(/\s+/gu, " ").trim() ?? "";
}

/**
 * Shows each element's text as WordArt in its style. Its own content stays, visually hidden,
 * so links keep working and the text is still read out. Skips an element shown before. Measures
 * every one first and changes the page once, so the page lays out once; each drawing is painted
 * when it comes near the screen.
 */
function showAsWordArt(entries: WordArtEntry[]): void {
  const shown = entries.filter(
    ({ element }) => element.dataset.wordart === undefined && textOf(element) !== "",
  );
  const [first] = shown;
  if (first === undefined) {
    return;
  }
  for (const { element, style } of shown) {
    element.dataset.wordart = style;
  }
  const plans = planWordArts(
    first.element.ownerDocument,
    shown.map(({ element, style }) => ({ style, text: textOf(element) })),
  );
  placeWordArts(shown, plans);
}

export type { WordArtEntry };
export { showAsWordArt };
