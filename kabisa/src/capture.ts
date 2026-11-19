// The Kabisa capture: which pages to capture and what to keep. Dev only.
// The owner reads the keep rules below.
import type { CaptureDefinition, CapturePage } from "../../shared/dev/capture/capture.ts";
import { SECTION_WORDS, isEnglish, pageType } from "./page-type.ts";
import type { ScrubRules } from "../../shared/dev/scrub/rules.ts";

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

/** The capture's name: "en-" for English, the page type, and the path's hash; "home" alone for a homepage. */
function captureName(pathname: string): string {
  const language = isEnglish(pathname) ? "en-" : "";
  const type = pageType(pathname);
  return type === "home" ? `${language}home` : `${language}${type}-${pathHash(pathname)}`;
}

function capturePage(document: Document, location: Location): CapturePage {
  return {
    async collect() {
      return { data: null, meta: {} };
    },
    name: captureName(location.pathname),
    root: document.body,
    styleRoot: document.body,
  };
}

const captureDefinition: CaptureDefinition = {
  page: capturePage,
  rules,
  scriptId: "kabisa",
};

export { captureDefinition, captureName };
