// The Kabisa capture: which pages to capture and what to keep. Dev only.
// The owner reads the keep rules below.
import type { CaptureDefinition, CapturePage } from "../../shared/dev/capture/capture.ts";
import type { ScrubRules } from "../../shared/dev/scrub/rules.ts";

/** The site's sections: each first path segment that groups pages of one type. */
const SECTION_WORDS = [
  "blog",
  "cases",
  "insights",
  "jobs",
  "news",
  "nieuws",
  "sectoren",
  "services",
  "tech",
  "techniques-tools",
];
const SECTIONS = new Set(SECTION_WORDS);

const rules: ScrubRules = {
  keepAttributes: [],
  keepIdPatterns: [],
  keepJsonPaths: [],
  // The site's sections, so a capture's links keep their page type.
  keepRouteWords: [...SECTION_WORDS, "en"],
  keepUiWords: [],
  mapUrl: () => null,
};

const HASH_MULTIPLIER = 31;
const HASH_MODULUS = 2_147_483_647;
const BASE_36 = 36;

/** A short hash of the path, so names are unique without the page's real slug. */
function pathHash(pathname: string): string {
  let hash = 0;
  for (const character of pathname) {
    hash = (hash * HASH_MULTIPLIER + (character.codePointAt(0) ?? 0)) % HASH_MODULUS;
  }
  return hash.toString(BASE_36);
}

/**
 * The capture's name: the language, the page type (the path's first segment, or "page" for
 * one-off pages), list or detail, and the path's hash. "home" for the homepage.
 */
function pageName(pathname: string): string {
  const segments = pathname.split("/").filter(Boolean);
  const language = segments[0] === "en" ? "en-" : "";
  if (language !== "") {
    segments.shift();
  }
  if (segments.length === 0) {
    return `${language}home`;
  }
  const [section] = segments;
  const pageType = SECTIONS.has(section) ? section : "page";
  const kind = segments.length > 1 || pageType === "page" ? "detail" : "list";
  return `${language}${pageType}-${kind}-${pathHash(pathname)}`;
}

function capturePage(document: Document, location: Location): CapturePage {
  return {
    async collect() {
      return { data: null, meta: {} };
    },
    name: pageName(location.pathname),
    root: document.body,
    styleRoot: document.body,
  };
}

const captureDefinition: CaptureDefinition = {
  page: capturePage,
  rules,
  scriptId: "kabisa",
};

export { captureDefinition, pageName };
