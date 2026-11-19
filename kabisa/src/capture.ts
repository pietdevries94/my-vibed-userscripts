// The Kabisa capture: which pages to capture and what to keep. Dev only.
// The owner reads the keep rules below.
import type { CaptureDefinition, CapturePage } from "../../shared/dev/capture/capture.ts";
import type { ScrubRules } from "../../shared/dev/scrub/rules.ts";

const rules: ScrubRules = {
  keepAttributes: [],
  keepIdPatterns: [],
  keepJsonPaths: [],
  // The site's sections, so a capture's links keep their page type.
  keepRouteWords: ["cases", "contact", "en", "insights", "jobs", "nieuws", "services", "over-ons"],
  keepUiWords: [],
  mapUrl: () => null,
};

/** The capture's name: the path's first segment, or "home". */
function pageName(pathname: string): string {
  const segments = pathname.split("/").filter(Boolean);
  if (segments[0] === "en") {
    segments.shift();
  }
  if (segments.length === 0) {
    return "home";
  }
  return segments.length > 1 ? `${segments[0]}-detail` : segments[0];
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
