import { findBoardCardIds, isBoardLocation } from "./board.ts";
import { JSDOM } from "jsdom";
import assert from "node:assert/strict";
import { test } from "node:test";

test("recognises a board location", () => {
  assert.equal(
    isBoardLocation({ pathname: "/my-org/my-project/_boards/board/t/My%20Team/User%20Stories" }),
    true,
  );
  assert.equal(
    isBoardLocation({
      pathname: "/my-org/my-project/_backlogs/backlog/t/My%20Team/User%20Stories",
    }),
    false,
  );
  assert.equal(
    isBoardLocation({ pathname: "/my-org/my-project/_git/my-repo/pullrequests" }),
    false,
  );
});

test("finds the work item id of each card once", () => {
  const { document } = new JSDOM(`
    <div class="wit-card" data-itemid="101"></div><div class="wit-card" data-itemid="102"></div>
    <div class="wit-card" data-itemid="101"></div><div class="wit-card" data-itemid="new"></div><div class="wit-card"></div>
  `).window;
  assert.deepEqual(findBoardCardIds(document), [101, 102]);
});
