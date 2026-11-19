import { isEnglish, pageType } from "./page-type.ts";
import assert from "node:assert/strict";
import { test } from "node:test";

test("the homepage in either language is home", () => {
  assert.equal(pageType("/"), "home");
  assert.equal(pageType("/en/"), "home");
});

test("a section's index is its list, a page in it its detail", () => {
  assert.equal(pageType("/cases/"), "cases-list");
  assert.equal(pageType("/en/services/invented-service/"), "services-detail");
});

test("a page outside the sections is a page detail", () => {
  assert.equal(pageType("/invented-page/"), "page-detail");
});

test("English pages start with /en/", () => {
  assert.equal(isEnglish("/en/cases/"), true);
  assert.equal(isEnglish("/cases/"), false);
});
