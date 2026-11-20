// Windows 98 mode's failure-count checks: what a pixel diff cannot see. Each opens every page
// type's capture on the fake site. Dev file only.
import type { FailureCheck } from "../../shared/dev/restyle/restyle-config.ts";
import { PAGE_TYPES } from "./page-types.ts";
import type { Page } from "playwright";
import { inSequence } from "../../shared/dev/restyle/in-sequence.ts";

/** How long a page gets for the script to mark windows and draw WordArt. */
const SETTLE_MS = 2500;

/** Runs `find` on each page type's capture; returns its failures, each with the page type. */
async function onEveryPageType(
  page: Page,
  fakeSiteOrigin: string,
  find: () => string[],
): Promise<string[]> {
  const perType = await inSequence(PAGE_TYPES, async (type) => {
    await page.request.get(
      `${fakeSiteOrigin}/__dev/show-capture?page=${type.page}&name=${type.capture}`,
    );
    // DOM ready is enough: the script runs then, and a scrubbed picture can keep "load" waiting.
    await page.goto(fakeSiteOrigin + type.path, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(SETTLE_MS);
    const failures = await page.evaluate(find);
    return failures.map((failure) => `${type.page}: ${failure}`);
  });
  await page.request.get(`${fakeSiteOrigin}/__dev/reset`);
  return perType.flat();
}

/** Every top-level section is a window: the script marked it and its title bar shows. */
function sectionsNotWindows(): string[] {
  const sections = ".e-con.e-parent, .elementor-section.elementor-top-section";
  return [...document.querySelectorAll(sections)]
    .filter(
      (section) =>
        section.parentElement?.closest(sections) === null &&
        section.closest(".elementor-location-header, .elementor-location-footer") === null,
    )
    .filter((section) => !section.classList.contains("kabisa98-window"))
    .map((section) => `a section is no window: ${section.className.slice(0, 60)}`);
}

/** Every h1 and h2 outside the header, footer and cards shows WordArt with a drawn canvas. */
function headingsWithoutWordArt(): string[] {
  return [...document.querySelectorAll("h1, h2")]
    .filter(
      (heading) =>
        heading.closest(
          ".elementor-location-header, .elementor-location-footer, .jet-listing-grid__item",
        ) === null && heading.textContent.trim() !== "",
    )
    .filter((heading) => {
      const canvas = heading.querySelector("[aria-hidden]")?.shadowRoot?.querySelector("canvas");
      return canvas === null || canvas === undefined || canvas.width === 0;
    })
    .map((heading) => `no WordArt on "${heading.textContent.trim().slice(0, 30)}"`);
}

/**
 * No WordArt drawing has ink on both its canvas's left and right edges: a drawing narrower
 * than its text. A shadow may reach one edge, as it does on makewordart.com.
 */
function clippedWordArt(): string[] {
  return [...document.querySelectorAll<HTMLElement>("[data-wordart]")].flatMap((heading) => {
    const canvas = heading.querySelector("[aria-hidden]")?.shadowRoot?.querySelector("canvas");
    const context = canvas?.getContext("2d");
    if (canvas === null || canvas === undefined || context === null || context === undefined) {
      return [];
    }
    const edges = [0, canvas.width - 1].map((column) =>
      context
        .getImageData(column, 0, 1, canvas.height)
        .data.some((value, index) => index % 4 === 3 && value > 0),
    );
    return edges.every(Boolean)
      ? [`WordArt cut off: "${heading.textContent?.trim().slice(0, 30) ?? ""}"`]
      : [];
  });
}

/** No visible element on the first screen has rounded corners. */
function roundedCorners(): string[] {
  return [...document.querySelectorAll("body *")]
    .filter((element) => {
      const box = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return (
        box.width > 0 &&
        box.top < innerHeight &&
        style.visibility !== "hidden" &&
        style.borderTopLeftRadius !== "0px"
      );
    })
    .map((element) => `rounded: ${element.tagName.toLowerCase()}.${element.classList[0] ?? ""}`);
}

/** The page does not scroll sideways. */
function sidewaysScroll(): string[] {
  const root = document.documentElement;
  return root.scrollWidth > root.clientWidth
    ? [`scrolls sideways: ${root.scrollWidth} > ${root.clientWidth}`]
    : [];
}

/**
 * No widget in a window draws over the next one in its column: a negative margin from the site
 * can pull it up once the text is smaller.
 */
function overlappingWidgets(): string[] {
  return [...document.querySelectorAll(".kabisa98-window .elementor-widget")]
    .filter((widget) => widget.closest(".jet-listing-grid__item") === null)
    .flatMap((widget) => {
      const next = widget.nextElementSibling;
      if (next === null || !next.classList.contains("elementor-widget")) {
        return [];
      }
      const [above, below] = [widget, next].map((part) =>
        (
          part.querySelector(":scope > .elementor-widget-container") ?? part
        ).getBoundingClientRect(),
      );
      const isSideBySide = below.left >= above.right || below.right <= above.left;
      const isEmpty = above.height === 0 || below.height === 0;
      return !isSideBySide && !isEmpty && below.top < above.bottom - 1
        ? [`widgets overlap: ${next.className.slice(0, 60)}`]
        : [];
    });
}

const everySectionIsAWindow: FailureCheck = {
  failures: async (page, origin) => onEveryPageType(page, origin, sectionsNotWindows),
  name: "sections-not-windows",
};

const wordArtIsDrawn: FailureCheck = {
  failures: async (page, origin) => onEveryPageType(page, origin, headingsWithoutWordArt),
  name: "headings-without-wordart",
};

const wordArtIsWhole: FailureCheck = {
  failures: async (page, origin) => onEveryPageType(page, origin, clippedWordArt),
  name: "wordart-cut-off",
};

const noRoundedCorners: FailureCheck = {
  failures: async (page, origin) => onEveryPageType(page, origin, roundedCorners),
  name: "rounded-corners",
};

const noSidewaysScroll: FailureCheck = {
  failures: async (page, origin) => onEveryPageType(page, origin, sidewaysScroll),
  name: "sideways-scroll",
};

const widgetsDoNotOverlap: FailureCheck = {
  failures: async (page, origin) => onEveryPageType(page, origin, overlappingWidgets),
  name: "widgets-overlap",
};

export {
  everySectionIsAWindow,
  noRoundedCorners,
  noSidewaysScroll,
  wordArtIsDrawn,
  widgetsDoNotOverlap,
  wordArtIsWhole,
};
