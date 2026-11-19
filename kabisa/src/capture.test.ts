import assert from "node:assert/strict";
import { captureName } from "./capture.ts";
import { test } from "node:test";

test("the homepage in each language is named home", () => {
  assert.equal(captureName("/"), "home");
  assert.equal(captureName("/en/"), "en-home");
});

test("a section's index is a list, a page in it a detail, each with its path's hash", () => {
  assert.match(captureName("/cases/"), /^cases-list-[0-9a-z]+$/u);
  assert.match(captureName("/en/services/invented-service/"), /^en-services-detail-[0-9a-z]+$/u);
  assert.notEqual(captureName("/cases/invented-a/"), captureName("/cases/invented-b/"));
});

test("a page outside the sections is a page detail", () => {
  assert.match(captureName("/invented-page/"), /^page-detail-[0-9a-z]+$/u);
});
