import assert from "node:assert/strict";
import { pageName } from "./capture.ts";
import { test } from "node:test";

test("the homepage in each language is named home", () => {
  assert.equal(pageName("/"), "home");
  assert.equal(pageName("/en/"), "en-home");
});

test("a section's index is a list, a page in it a detail, each with its path's hash", () => {
  assert.match(pageName("/cases/"), /^cases-list-[0-9a-z]+$/u);
  assert.match(pageName("/en/services/invented-service/"), /^en-services-detail-[0-9a-z]+$/u);
  assert.notEqual(pageName("/cases/invented-a/"), pageName("/cases/invented-b/"));
});

test("a page outside the sections is a page detail", () => {
  assert.match(pageName("/invented-page/"), /^page-detail-[0-9a-z]+$/u);
});
