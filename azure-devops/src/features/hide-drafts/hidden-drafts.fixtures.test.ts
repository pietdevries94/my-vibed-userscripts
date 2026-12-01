import { JSDOM } from "jsdom";
import assert from "node:assert/strict";
import { buildFixtureDom } from "../../../../shared/dev/fake-site/fixture-dom.ts";
import { scriptFixtures } from "../../../../shared/dev/fixtures.ts";
import { showDraftsHidden } from "./hidden-drafts.ts";
import { test } from "node:test";

const fixtures = scriptFixtures(import.meta.dirname);

const ignoreClick = (): void => undefined;

function capturedPage(page: string): Document {
  const { document } = new JSDOM("<!doctype html><body></body>").window;
  const root = buildFixtureDom(document, fixtures.read(`${page}.html`));
  if (root === null) {
    throw new Error("the fixture has no root element");
  }
  document.body.append(root);
  return document;
}

const hiddenIds = (document: Document): string[] =>
  [...document.querySelectorAll("[data-fix-ado-hidden-draft]")].map(
    (row) => row.getAttribute("href")?.match(/pullrequest\/(?<id>\d+)/u)?.groups?.id ?? "",
  );

test("hides the draft in the captured repository list", { skip: fixtures.skip }, () => {
  const document = capturedPage("pr-list");
  showDraftsHidden(document, true, ignoreClick);
  const hidden = hiddenIds(document);
  assert.ok(hidden.includes("1001"));
  assert.ok(!hidden.includes("1002"));
  const banners = [...document.querySelectorAll(".fix-ado-hidden-drafts-count")];
  assert.ok(banners.length > 0);
  assert.ok(banners.every((banner) => /^\d+ drafts? hidden$/u.test(banner.textContent)));
});
