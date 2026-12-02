// How Azure DevOps loads a pull request list: the shapes of the requests it sent and of the
// data providers in the page, without a single value. Dev file only.
import { urlShape } from "./capture-theme-watch.ts";

/** Keys made of words, such as `commentCount`. Ids, numbers and names with spaces are not. */
const KEPT_KEY = /^[A-Za-z_$][\w$.-]{0,80}$/u;
const MAX_DEPTH = 6;
const LOAD_INITIATORS = new Set(["fetch", "xmlhttprequest"]);

/** The shape of an object: its keys, with "x" for the others, and the shape of each value. */
function objectShape(value: object, depth: number): Record<string, unknown> {
  // A map keyed by ids holds entries of one shape: the first one stands for them all.
  const shape: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value)) {
    shape[KEPT_KEY.test(key) ? key : "x"] ??= jsonShape(entry, depth + 1);
  }
  return shape;
}

/** The keys and value types of a JSON value. Other keys become "x"; deeper than the cap is "…". */
function jsonShape(value: unknown, depth = 0): unknown {
  if (depth > MAX_DEPTH) {
    return "…";
  }
  if (Array.isArray(value)) {
    return value.length === 0 ? [] : [jsonShape(value[0], depth + 1)];
  }
  if (value === null || typeof value !== "object") {
    return value === null ? "null" : typeof value;
  }
  return objectShape(value, depth);
}

/** The data providers in the page's own JSON, by id, as shapes. */
function dataProviderShapes(document: Document): Record<string, unknown> {
  const parsed: unknown = JSON.parse(
    document.querySelector("script#dataProviders")?.textContent ?? "{}",
  );
  if (typeof parsed !== "object" || parsed === null || !("data" in parsed)) {
    return {};
  }
  const { data } = parsed;
  if (typeof data !== "object" || data === null) {
    return {};
  }
  return Object.fromEntries(Object.entries(data).map(([id, entry]) => [id, jsonShape(entry)]));
}

/** The shapes of the requests the page's code sent since it loaded, each once. */
function loadRequestShapes(): string[] {
  const shapes = performance
    .getEntriesByType("resource")
    .filter(
      (entry) =>
        entry instanceof PerformanceResourceTiming && LOAD_INITIATORS.has(entry.initiatorType),
    )
    .map((entry) => urlShape(entry.name));
  return [...new Set(shapes)];
}

export { dataProviderShapes, jsonShape, loadRequestShapes };
