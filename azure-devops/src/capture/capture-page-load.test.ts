import { dataProviderShapes, jsonShape } from "./capture-page-load.ts";
import { JSDOM } from "jsdom";
import assert from "node:assert/strict";
import { test } from "node:test";

// Invented values. None of them may reach the shape.
const PERSON = "Quill Barrow";
const TITLE = "Fix the ledger rounding";

test("a shape keeps the keys and types, never a value", () => {
  const shape = jsonShape({
    pullRequests: [{ commentCount: 4, createdBy: { displayName: PERSON }, title: TITLE }],
  });
  assert.deepEqual(shape, {
    pullRequests: [
      { commentCount: "number", createdBy: { displayName: "string" }, title: "string" },
    ],
  });
  assert.doesNotMatch(JSON.stringify(shape), /Quill|ledger|4/u);
});

test("a key that is an id or a name becomes x, and the first of them stands for all", () => {
  const shape = jsonShape({
    "0f8fad5b-d9cb-469f-a165-70867728950e": { title: TITLE },
    "4711": { title: TITLE },
    [PERSON]: { title: TITLE },
  });
  assert.deepEqual(shape, { x: { title: "string" } });
});

test("the shape stops deep down", () => {
  const shape = jsonShape({ a: { b: { c: { d: { e: { f: { g: { h: 1 } } } } } } } });
  assert.match(JSON.stringify(shape), /"…"/u);
});

test("the data providers the page carries, by id, as shapes", () => {
  const data = {
    "ms.vss-code-web.prs-list-data-provider": { pullRequests: [{ title: TITLE }] },
  };
  const { document } = new JSDOM(
    `<script id="dataProviders" type="application/json">${JSON.stringify({ data })}</script>`,
  ).window;
  assert.deepEqual(dataProviderShapes(document), {
    "ms.vss-code-web.prs-list-data-provider": { pullRequests: [{ title: "string" }] },
  });
});

test("a page without data providers has none", () => {
  assert.deepEqual(dataProviderShapes(new JSDOM("<p></p>").window.document), {});
});
