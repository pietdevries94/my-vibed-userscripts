// The fake kabisa.nl, on the shared fake-site base. `npm run dev kabisa` starts it.
// Every path shows a captured page of its page type, as static HTML with the CSS captured
// with it, so the site's `body` rules still apply. Open http://localhost:8787/__dev for links.
import type { FakeRequest, FakeResponse } from "../../shared/dev/fake-site/server.ts";
import { fixtureReader, htmlResponse, startFakeSite } from "../../shared/dev/fake-site/server.ts";
import { FAKE_SITE_PORT } from "../../build/bundle.ts";
import fs from "node:fs";
import { pageType } from "../src/page-type.ts";
import path from "node:path";

const SCRIPT_DIRECTORY = path.join(import.meta.dirname, "..");
const FIXTURES = path.join(SCRIPT_DIRECTORY, "fixtures");
const readFixture = fixtureReader(SCRIPT_DIRECTORY);
const HTTP_NOT_FOUND = 404;
/**
 * What the real site's scripts have done by the time a reader looks, which a capture leaves
 * out: Elementor shows the parts it fades in on scroll, and its entrance animations have ended.
 */
const SITE_BEHAVIOUR_CSS =
  ".elementor-invisible { visibility: visible !important; } .animated { animation: none !important; }";
/** A path that opens each page type, for the /__dev index. */
const EXAMPLE_PATHS: Record<string, string> = {
  home: "/",
  "page-detail": "/text-1/",
};

/** The captured page each page type shows, by page type; the default when not set. */
const shownCaptures = new Map<string, string>();

/** Every capture's name: its fixture's file name without .html. */
function captureNames(): string[] {
  return fs
    .readdirSync(FIXTURES)
    .filter((file) => file.endsWith(".html"))
    .map((file) => file.slice(0, -".html".length))
    .toSorted();
}

/** The page type a capture shows: its name without the language and the path's hash. */
function captureType(name: string): string {
  const withoutLanguage = name.replace(/^en-/u, "");
  return withoutLanguage === "home" ? "home" : withoutLanguage.replace(/-[0-9a-z]+$/u, "");
}

/** The capture a page type shows: the one set, else its first Dutch capture. */
function shownCapture(type: string): string | undefined {
  const ofType = captureNames().filter((name) => captureType(name) === type);
  return shownCaptures.get(type) ?? ofType.find((name) => !name.startsWith("en-")) ?? ofType[0];
}

function capturePageHtml(name: string): string {
  const body = readFixture(`${name}.html`);
  const css = fs.existsSync(path.join(FIXTURES, `${name}.css`)) ? readFixture(`${name}.css`) : "";
  const language = name.startsWith("en-") ? "en" : "nl";
  return `<!doctype html>
<html lang="${language}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Fake Kabisa: ${name}</title>
<style>${css}</style>
<style>${SITE_BEHAVIOUR_CSS}</style>
</head>
${body}
</html>`;
}

function respond(request: FakeRequest): FakeResponse | null {
  if (request.method !== "GET" || request.url.pathname === "/favicon.ico") {
    return null;
  }
  const name = shownCapture(pageType(request.url.pathname));
  if (name === undefined) {
    return {
      body: "No capture of this page type.",
      contentType: "text/plain",
      status: HTTP_NOT_FOUND,
    };
  }
  return htmlResponse(capturePageHtml(name));
}

/** Shows the named capture as its page type, or the default without a name. */
function showCapture(query: URLSearchParams): Record<string, string | undefined> {
  const type = query.get("page") ?? "";
  const name = query.get("name") ?? "";
  if (name === "") {
    shownCaptures.delete(type);
  } else {
    shownCaptures.set(type, name);
  }
  return { [type]: shownCapture(type) };
}

function resetCaptures(): string {
  shownCaptures.clear();
  return "reset";
}

function examplePath(type: string): string {
  const known = EXAMPLE_PATHS[type];
  if (known !== undefined) {
    return known;
  }
  const section = type.replace(/-(?:list|detail)$/u, "");
  return type.endsWith("-list") ? `/${section}/` : `/${section}/text-1/`;
}

startFakeSite(
  {
    actions: () => [
      {
        description:
          "Shows a capture as its page type, such as page=cases-detail&name=en-cases-detail-abc123. Without a name the page type shows its default capture again.",
        example: "page=home&name=en-home",
        name: "show-capture",
        run: showCapture,
      },
      {
        description: "Every page type shows its default capture again.",
        example: "",
        name: "reset",
        run: resetCaptures,
      },
    ],
    pages: () =>
      [...new Set(captureNames().map((name) => captureType(name)))].map((type) => ({
        label: `${type} (${shownCapture(type) ?? "none"})`,
        path: examplePath(type),
      })),
    respond,
  },
  FAKE_SITE_PORT,
);
console.log(`Fake Kabisa: http://localhost:${FAKE_SITE_PORT}/__dev`);
