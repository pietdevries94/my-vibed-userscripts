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
  return new JSDOM(`<!doctype html><body>${body}</body>`, {
    url: "https://example.test/org/project/_git/repo/pullrequests",
  }).window as unknown as Window & typeof globalThis;
}

const HUB_LINK =
  '<a id="hub" class="navigation-link" href="/org/project/_git/repo/pullrequests">Pull requests</a>';
const SELECTED_TAB =
  '<a id="tab" class="bolt-tab selected" href="/org/project/_git/repo/pullrequests">Mine</a>';
const OTHER_TAB = '<a class="bolt-tab" href="/org/project/_git/other/pullrequests">Other</a>';

/** The ids of the links clicked, without following them. */
function clickedLinks(window: Window & typeof globalThis): string[] {
  const clicked: string[] = [];
  window.document.addEventListener("click", (event) => {
    if (event.target instanceof window.HTMLElement) {
      clicked.push(event.target.id);
    }
    event.preventDefault();
  });
  return clicked;
}

test("a refresh clicks Azure DevOps's own side panel link to the page", () => {
  const window = windowWith(`${OTHER_TAB}${SELECTED_TAB}${HUB_LINK}`);
  const clicked = clickedLinks(window);
  assert.equal(refreshWhenIdle(window), "side-panel-link");
  assert.deepEqual(clicked, ["hub"]);
});

test("without a side panel link, a refresh clicks the page's selected tab", () => {
  const window = windowWith(`${OTHER_TAB}${SELECTED_TAB}`);
  const clicked = clickedLinks(window);
  assert.equal(refreshWhenIdle(window), "selected-tab");
  assert.deepEqual(clicked, ["tab"]);
});

test("a refresh waits while the owner has a dialog open", () => {
  const window = windowWith(`<dialog open></dialog>${HUB_LINK}`);
  const clicked = clickedLinks(window);
  assert.equal(refreshWhenIdle(window), null);
  assert.deepEqual(clicked, []);
});

test("a refresh moments after the last one waits", () => {
  const window = windowWith(HUB_LINK);
  const clicked = clickedLinks(window);
  refreshWhenIdle(window);
  assert.equal(refreshWhenIdle(window), null);
  assert.deepEqual(clicked, ["hub"]);
});
