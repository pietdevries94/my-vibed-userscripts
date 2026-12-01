import assert from "node:assert/strict";
import { hiddenCountChip } from "./hidden-count.ts";
import { test } from "node:test";

test("the chip counts the hidden drafts while the switch is on", () => {
  assert.equal(hiddenCountChip(true, 3), "3 hidden");
  assert.equal(hiddenCountChip(true, 1), "1 hidden");
  assert.equal(hiddenCountChip(true, 0), "None hidden");
  assert.equal(hiddenCountChip(false, 0), null);
});
