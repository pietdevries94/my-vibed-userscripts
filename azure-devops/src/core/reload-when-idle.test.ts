import { isOwnerBusy, refreshWhenIdle } from "./reload-when-idle.ts";
import { JSDOM } from "jsdom";
import assert from "node:assert/strict";
import { test } from "node:test";

function documentWith(body: string): Document {
  return new JSDOM(`<!doctype html><body>${body}</body>`).window.document;
}

test("an open native dialog keeps the page from reloading", () => {
  assert.equal(isOwnerBusy(documentWith("<dialog open><button>Save</button></dialog>")), true);
});

test("a dialog marked with the dialog role keeps the page from reloading", () => {
  assert.equal(isOwnerBusy(documentWith('<div role="dialog">A work item</div>')), true);
});

test("a closed native dialog lets the page reload", () => {
  assert.equal(isOwnerBusy(documentWith("<dialog><button>Save</button></dialog>")), false);
});

function documentWithFocusOn(body: string): Document {
  const document = documentWith(body);
  document.querySelector<HTMLElement>("#focused")?.focus();
  return document;
}

test("focus in a text field or editor keeps the page from reloading", () => {
  assert.equal(isOwnerBusy(documentWithFocusOn('<input id="focused">')), true);
  assert.equal(isOwnerBusy(documentWithFocusOn('<textarea id="focused"></textarea>')), true);
});

test("focus on a checkbox or a button that is an input lets the page reload", () => {
  assert.equal(isOwnerBusy(documentWithFocusOn('<input id="focused" type="checkbox">')), false);
  assert.equal(isOwnerBusy(documentWithFocusOn('<input id="focused" type="button">')), false);
});

function windowWith(body: string): Window & typeof globalThis {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- JSDOM's window stands in for the browser's
  return new JSDOM(`<!doctype html><body>${body}</body>`, { url: "https://example.test/pulls" })
    .window as unknown as Window & typeof globalThis;
}

function popstateCount(window: Window): () => number {
  let count = 0;
  window.addEventListener("popstate", () => {
    count += 1;
  });
  return () => count;
}

test("a refresh tells the app to show the address again, without a reload", () => {
  const window = windowWith("");
  const popstates = popstateCount(window);
  assert.equal(refreshWhenIdle(window), true);
  assert.equal(popstates(), 1);
  assert.equal(window.location.href, "https://example.test/pulls");
});

test("a refresh waits while the owner has a dialog open", () => {
  const window = windowWith("<dialog open></dialog>");
  const popstates = popstateCount(window);
  assert.equal(refreshWhenIdle(window), false);
  assert.equal(popstates(), 0);
});

test("a refresh moments after the last one waits", () => {
  const window = windowWith("");
  const popstates = popstateCount(window);
  refreshWhenIdle(window);
  assert.equal(refreshWhenIdle(window), false);
  assert.equal(popstates(), 1);
});
