import type { BoardWorkItem } from "./board.ts";
import { JSDOM } from "jsdom";
import type { WorkItemUpdate } from "../features/days-in-column/days-in-column.ts";
import assert from "node:assert/strict";
import { columnEnteredAt } from "../features/days-in-column/days-in-column.ts";
import { findBoardCardIds } from "./board.ts";
import { scriptFixtures } from "../../../shared/dev/fixtures.ts";
import { test } from "node:test";

const fixtures = scriptFixtures(import.meta.dirname);

interface CapturedBoard {
  data: {
    myUserId: string | null;
    workItems: BoardWorkItem[];
    /** Added with the days in column feature. Older captures lack it. */
    updatesByWorkItemId?: Record<string, WorkItemUpdate[]>;
  };
}

function capturedBoard(): CapturedBoard {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the capture writes this shape
  return JSON.parse(fixtures.read("board.json")) as CapturedBoard;
}

test(
  "finds every card of the captured board, the same ones as its work items",
  {
    skip: fixtures.skip,
  },
  () => {
    const { document } = new JSDOM(fixtures.read("board.html")).window;
    const cardIds = findBoardCardIds(document);
    assert.ok(cardIds.length > 0);
    assert.deepEqual(
      cardIds.toSorted((left, right) => left - right),
      capturedBoard()
        .data.workItems.map(({ id }) => id)
        .toSorted((left, right) => left - right),
    );
  },
);

test("each captured card has a date it entered its column", { skip: fixtures.skip }, (context) => {
  const { updatesByWorkItemId } = capturedBoard().data;
  if (updatesByWorkItemId === undefined) {
    context.skip("the board capture predates the days in column feature");
    return;
  }
  const cards = Object.values(updatesByWorkItemId);
  assert.ok(cards.length > 0);
  for (const updates of cards) {
    const enteredAt = columnEnteredAt(updates);
    assert.ok(enteredAt !== null, "a board column change in the updates");
    assert.ok(!Number.isNaN(Date.parse(enteredAt)));
  }
});
