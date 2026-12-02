import assert from "node:assert/strict";
import { countComments } from "./comment-count.ts";
import { test } from "node:test";

const text = { commentType: "text" };
const system = { commentType: "system" };

test("counts the threads with a comment, and the active ones among them", () => {
  const count = countComments([
    { comments: [text], id: 1, status: "active" },
    { comments: [text], id: 2, status: "pending" },
    { comments: [text], id: 3, status: "fixed" },
    { comments: [text], id: 4, isDeleted: true, status: "active" },
    { comments: [system], id: 5, properties: { CodeReviewThreadType: { $value: "VoteUpdate" } } },
  ]);

  assert.deepEqual(count, { active: 2, total: 3 });
});
