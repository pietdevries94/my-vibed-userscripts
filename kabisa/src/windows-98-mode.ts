// Windows 98 mode's page work, for the stylesheet: the page type on <html>, a window per
// top-level section with its first heading as the window title, and WordArt headings.
import type { WordArtEntry } from "../../shared/runtime/wordart/wordart.ts";
import type { WordArtStyle } from "../../shared/runtime/wordart/wordart-styles.ts";
import { pageType } from "./page-type.ts";
import { showAsWordArt } from "../../shared/runtime/wordart/wordart.ts";

/** The attribute on <html> that holds the page type. */
const PAGE_ATTRIBUTE = "data-kabisa-win98";
const WINDOW_CLASS = "kabisa98-window";
/** A window whose section holds only a background photo, such as a banner. */
const PICTURE_WINDOW_CLASS = "kabisa98-picture-window";
/** A section whose photo stays put while the page scrolls: the photo goes. */
const FIXED_PHOTO_CLASS = "kabisa98-fixed-photo";
/** A section whose background is a gradient: it goes. */
const GRADIENT_CLASS = "kabisa98-gradient";
/** The class Elementor adds once it has loaded a section's background. */
const LAZY_LOADED_CLASS = "e-lazyloaded";
/** A widget the site aligns to the right, aligned to the start in a window. */
const ALIGN_START_CLASS = "kabisa98-align-start";
/** A text widget on a section's photo, which gets a pane to read on. */
const ON_PHOTO_CLASS = "kabisa98-on-photo";
/** A WordArt heading after the first in its window, such as one step of a list. */
const SUBHEADING_CLASS = "kabisa98-subheading";
const WINDOW_TITLE_ATTRIBUTE = "data-kabisa98-title";
/** The title of a window whose section has no heading, as the footer's. */
const UNTITLED_WINDOW = "Kabisa";
/** An Elementor section that holds others, or an old-style top section. */
const SECTION_SELECTOR = ".e-con.e-parent, .elementor-section.elementor-top-section";
const HEADER_SELECTOR = ".elementor-location-header";
/** The footer is a window of its own, titled by the stylesheet. */
const FOOTER_SELECTOR = ".elementor-location-footer";
/** The page title's WordArt; section headings take the others in turn. */
const PAGE_TITLE_STYLE: WordArtStyle = "rainbow";
/** Headings longer than this many characters get a wide style: a narrow one runs the words together. */
const LONG_HEADING_LENGTH = 24;
const WIDE_HEADING_STYLES: readonly WordArtStyle[] = ["horizon", "sunset", "aqua"];
const SECTION_HEADING_STYLES: readonly WordArtStyle[] = [
  "superhero",
  "horizon",
  "purple",
  "red-blue",
  "blues",
  "sunset",
  "gray-block",
  "aqua",
];

/** WordPress's own page content, on a page that Elementor did not build. */
const PLAIN_CONTENT_SELECTOR = "main.site-main > .page-content";

/**
 * Sections that sit in no other section, outside the header and footer, and plain page content
 * that has no sections but something to show: each becomes a window.
 */
function topLevelSections(document: Document): HTMLElement[] {
  const plain = [...document.querySelectorAll<HTMLElement>(PLAIN_CONTENT_SELECTOR)].filter(
    (content) =>
      content.querySelector(SECTION_SELECTOR) === null &&
      (content.textContent?.trim() !== "" ||
        content.querySelector("img, video, iframe, form") !== null),
  );
  return [...plain, ...document.querySelectorAll<HTMLElement>(SECTION_SELECTOR)].filter(
    (section) =>
      section.parentElement?.closest(SECTION_SELECTOR) === null &&
      section.closest(`${HEADER_SELECTOR}, ${FOOTER_SELECTOR}`) === null,
  );
}

function markWindows(document: Document): void {
  for (const section of topLevelSections(document)) {
    section.classList.add(WINDOW_CLASS);
    const isPictureOnly =
      section.textContent?.trim() === "" &&
      section.querySelector("img, video, iframe, form") === null;
    section.classList.toggle(PICTURE_WINDOW_CLASS, isPictureOnly);
    const heading = section.querySelector("h1, h2, h3");
    const title = heading?.textContent?.replaceAll(/\s+/gu, " ").trim() ?? "";
    section.setAttribute(WINDOW_TITLE_ATTRIBUTE, title === "" ? UNTITLED_WINDOW : title);
  }
}

/**
 * An h3 in a row of h2 peers, such as one step of a list whose others are h2: the site's markup
 * is inconsistent there, and the step should look like its peers. Peers are the first heading
 * of each sibling of the heading's own container.
 */
function peerHeadings(document: Document): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>(".kabisa98-window h3")].filter((heading) => {
    const box = heading.closest(".e-con.e-child");
    const siblings =
      box?.parentElement === null || box === null ? [] : [...box.parentElement.children];
    const peers = siblings
      .filter((sibling) => sibling !== box)
      .map((sibling) => sibling.querySelector("h1, h2, h3")?.localName);
    return peers.length > 0 && peers.every((level) => level === "h2");
  });
}

/** The page's h1 and h2 outside the header, footer and listing cards, each with its WordArt style. */
function headingWordArts(document: Document): WordArtEntry[] {
  const headings = [...document.querySelectorAll<HTMLElement>("h1, h2")].filter(
    (heading) =>
      heading.closest(`${HEADER_SELECTOR}, ${FOOTER_SELECTOR}, .jet-listing-grid__item`) === null,
  );
  let sectionHeadingCount = 0;
  return [...headings, ...peerHeadings(document)].map((element) => {
    if (element.localName === "h1") {
      return { element, style: PAGE_TITLE_STYLE };
    }
    const styles =
      (element.textContent?.trim().length ?? 0) > LONG_HEADING_LENGTH
        ? WIDE_HEADING_STYLES
        : SECTION_HEADING_STYLES;
    const style = styles[sectionHeadingCount % styles.length];
    sectionHeadingCount += 1;
    return { element, style: style ?? PAGE_TITLE_STYLE };
  });
}

/** Marks every WordArt heading but the first in its window: those are drawn smaller. */
function markSubheadings(headings: HTMLElement[]): void {
  const seen = new Set<Element>();
  for (const heading of headings) {
    const window = heading.closest(`.${WINDOW_CLASS}`);
    if (window !== null && heading.localName !== "h1") {
      heading.classList.toggle(SUBHEADING_CLASS, seen.has(window));
      seen.add(window);
    }
  }
}

/** Text widgets that sit on a section's photo: each gets a pane of its own, so it reads. */
const TEXT_WIDGET_SELECTOR =
  ".elementor-widget-text-editor, .elementor-widget-icon-list, .elementor-widget-heading:not(:has(h1, h2))";

/** Elementor's sections, whose background can be a photo or a gradient. */
const BACKGROUND_SECTION_SELECTOR = ".e-con, .elementor-section";

/**
 * Marks a section by its background, which CSS cannot select by: a gradient goes, as Windows 98
 * has none; a photo fixed behind the scrolling page goes; the text widgets on any other photo
 * get a pane to read on.
 */
function markPhoto(section: HTMLElement): void {
  const style = section.ownerDocument.defaultView?.getComputedStyle(section);
  const image = style?.backgroundImage ?? "none";
  const isGradient = image !== "none" && !image.includes("url(");
  const isFixed =
    image.includes("url(") &&
    (style?.backgroundAttachment ?? "").split(",").some((value) => value.trim() === "fixed");
  section.classList.toggle(GRADIENT_CLASS, isGradient);
  section.classList.toggle(FIXED_PHOTO_CLASS, isFixed);
  if (image.includes("url(") && !isFixed && section.closest(".jet-listing-grid__item") === null) {
    for (const widget of section.querySelectorAll(TEXT_WIDGET_SELECTOR)) {
      widget.classList.add(ON_PHOTO_CLASS);
    }
  }
}

/** Marks every section by the background it has now. */
function markPhotos(document: Document): void {
  for (const section of document.querySelectorAll<HTMLElement>(BACKGROUND_SECTION_SELECTOR)) {
    markPhoto(section);
  }
}

/**
 * Marks a section again when Elementor loads its background late: it lazy loads backgrounds when
 * a section comes near the screen.
 */
function watchLazyPhotos(document: Document): void {
  const Observer = document.defaultView?.MutationObserver;
  if (Observer === undefined || document.body === null) {
    return;
  }
  new Observer((records) => {
    for (const { target, oldValue } of records) {
      const isNewlyLoaded =
        target instanceof HTMLElement &&
        target.classList.contains(LAZY_LOADED_CLASS) &&
        !(oldValue ?? "").split(" ").includes(LAZY_LOADED_CLASS);
      if (isNewlyLoaded) {
        markPhoto(target);
      }
    }
  }).observe(document.body, { attributeFilter: ["class"], attributeOldValue: true, subtree: true });
}

/**
 * Marks text that the site aligns to the right inside a window: it reads from the left, so two
 * columns sit next to each other rather than at the window's far edges.
 */
function markRightAligned(document: Document): void {
  const view = document.defaultView;
  for (const widget of document.querySelectorAll<HTMLElement>(
    `.${WINDOW_CLASS} .elementor-widget`,
  )) {
    const align = view?.getComputedStyle(widget).textAlign;
    if (align === "right" || align === "end") {
      widget.classList.add(ALIGN_START_CLASS);
    }
  }
}

/**
 * Marks what only the site's computed styles show. It runs again when the page has loaded:
 * Elementor's stylesheets for a page can arrive after the script starts.
 */
function markByStyle(document: Document): void {
  markPhotos(document);
  markRightAligned(document);
}

function startWindows98Mode(document: Document, location: { pathname: string }): void {
  document.documentElement.setAttribute(PAGE_ATTRIBUTE, pageType(location.pathname));
  markWindows(document);
  markByStyle(document);
  watchLazyPhotos(document);
  document.defaultView?.addEventListener(
    "load",
    () => {
      markByStyle(document);
    },
    { once: true },
  );
  const wordArts = headingWordArts(document);
  markSubheadings(wordArts.map(({ element }) => element));
  showAsWordArt(wordArts);
}

export { startWindows98Mode, topLevelSections };
