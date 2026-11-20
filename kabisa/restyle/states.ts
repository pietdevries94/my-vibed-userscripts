// Windows 98 mode's restyle: each page type's first screen with its artboard, the homepage's end,
// the failure-count checks and the pages the audit opens. Run with `npm run restyle:diff kabisa`
// and `npm run restyle:audit kabisa`; see the restyle skill. Dev file only.
import type {
  DiffState,
  FakeSitePage,
  RestyleConfig,
} from "../../shared/dev/restyle/restyle-config.ts";
import {
  everySectionIsAWindow,
  noRoundedCorners,
  noSidewaysScroll,
  widgetsDoNotOverlap,
  wordArtIsDrawn,
  wordArtIsWhole,
} from "./checks.ts";
import { PAGE_TYPES } from "./page-types.ts";
import { REPO_ROOT } from "../../build/scripts.ts";
import fs from "node:fs";
import path from "node:path";

const FIXTURES = path.join(REPO_ROOT, "kabisa", "fixtures");

/**
 * Pictures, icon fonts, SVG icons and WordArt differ by nature: the artboards leave them out,
 * and the site's screenshot hides them, frames included.
 */
const SITE_MASK =
  "img, svg, i, video, iframe, .elementor-icon, [data-wordart] [aria-hidden], .elementor-location-header .elementor-widget-theme-site-logo { visibility: hidden !important; }";

const states: DiffState[] = [
  ...PAGE_TYPES.map((type) => ({ ...type, name: type.page })),
  {
    act: async (page) => {
      await page.locator(".kabisa98-window .elementor-button").first().hover();
      await page.mouse.down();
    },
    artboard: "ButtonPressed",
    capture: "home",
    name: "button-pressed",
    page: "home",
    path: "/",
  },
  {
    act: async (page) => {
      await page.locator(".jet-checkboxes-list__button").nth(1).click();
      await page.mouse.move(0, 0);
    },
    artboard: "CasesFilter",
    capture: "cases-list-ryf0i7",
    name: "cases-filter-chosen",
    page: "cases-list",
    path: "/cases/",
  },
  {
    act: async (page) => {
      const item = page
        .locator(".elementor-location-header > section:first-child .jet-menu > li")
        .first();
      await item.hover();
      await item.locator(".jet-sub-menu > li > a").nth(1).hover();
    },
    artboard: "MenuOpen",
    capture: "home",
    name: "menu-open",
    page: "home",
    path: "/",
  },
  {
    act: async (page) => {
      await page.evaluate(() => {
        window.scrollTo({ behavior: "instant", top: document.documentElement.scrollHeight });
      });
    },
    artboard: "MainBottom",
    capture: "home",
    name: "home-end",
    page: "home",
    path: "/",
  },
];

/** Every captured page, in both languages: each fixture shown as its page type. */
function auditPages(): (FakeSitePage & { name: string })[] {
  const byPage = new Map(PAGE_TYPES.map((type) => [type.page, type.path]));
  return fs
    .readdirSync(FIXTURES)
    .filter((file) => file.endsWith(".html"))
    .map((file) => file.slice(0, -".html".length))
    .flatMap((capture) => {
      const bare = capture.replace(/^en-/u, "");
      const page = bare === "home" ? "home" : bare.replace(/-[0-9a-z]+$/u, "");
      const pagePath = byPage.get(page);
      return pagePath === undefined ? [] : [{ capture, name: capture, page, path: pagePath }];
    });
}

const config: RestyleConfig = {
  auditPages: auditPages(),
  checks: [
    everySectionIsAWindow,
    wordArtIsDrawn,
    wordArtIsWhole,
    noRoundedCorners,
    noSidewaysScroll,
    widgetsDoNotOverlap,
  ],
  masks: { design: "[data-glyph] { visibility: hidden !important; }", site: SITE_MASK },
  settings: {},
  states,
};

export default config;
