// Comments on the fake pull request lists. The add-comment action gives a listed pull request
// a new active comment thread, which its threads report, as on the inbox and repository list.
import type { FakeSiteAction } from "../../shared/dev/fake-site/server.ts";

/** How many comment threads the actions added, by pull request id. */
const addedCommentThreads = new Map<number, number>();

function addComment(query: URLSearchParams): unknown {
  const pullRequestId = Number(query.get("pullRequestId"));
  if (!Number.isInteger(pullRequestId)) {
    throw new TypeError("pullRequestId must be a whole number");
  }
  addedCommentThreads.set(pullRequestId, (addedCommentThreads.get(pullRequestId) ?? 0) + 1);
  return Object.fromEntries(addedCommentThreads);
}

/** The comment threads the actions added to a pull request. Their ids start at `firstId`. */
function commentThreadsOf(pullRequestId: number, firstId: number): unknown[] {
  return Array.from({ length: addedCommentThreads.get(pullRequestId) ?? 0 }, (_unused, index) => ({
    comments: [{ commentType: "text", content: "A new comment" }],
    id: firstId + index,
    status: "active",
  }));
}

const commentActions: FakeSiteAction[] = [
  {
    description:
      "Adds an active comment thread to a listed pull request. The list refreshes on its next check.",
    example: "pullRequestId=1011",
    name: "add-comment",
    run: addComment,
  },
];

export { addedCommentThreads, commentActions, commentThreadsOf };
