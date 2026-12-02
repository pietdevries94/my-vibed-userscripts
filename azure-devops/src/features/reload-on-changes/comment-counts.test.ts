import type { PullRequestRef } from "../../pull-requests/pull-request-link.ts";
import type { PullRequestThread } from "../../pull-requests/review-requests.ts";
import assert from "node:assert/strict";
import { fetchCommentCounts } from "./comment-counts.ts";
import { test } from "node:test";

const COMMENT_THREAD: PullRequestThread = { comments: [{ commentType: "text" }], id: 1 };

test("fetches the threads of the listed pull requests on screen, in their own repository", async () => {
  const requested: PullRequestRef[] = [];
  const client = {
    async getPullRequestThreads(pullRequest: PullRequestRef): Promise<PullRequestThread[]> {
      requested.push(pullRequest);
      return [COMMENT_THREAD, { ...COMMENT_THREAD, id: 2, status: "active" }];
    },
  };
  const listed = [
    { pullRequestId: 1, repository: { name: "ledger-api", project: { name: "Ledger" } } },
    { pullRequestId: 2, repository: { name: "ledger-ui", project: { name: "Ledger" } } },
  ];

  const counts = await fetchCommentCounts(client, listed, [1, 99]);

  assert.deepEqual(requested, [{ project: "Ledger", pullRequestId: 1, repository: "ledger-api" }]);
  assert.deepEqual([...counts], [[1, { active: 1, total: 2 }]]);
});

test("a listed pull request without its repository gets no count", async () => {
  const client = {
    getPullRequestThreads: async (): Promise<PullRequestThread[]> => [COMMENT_THREAD],
  };
  const counts = await fetchCommentCounts(client, [{ pullRequestId: 1 }], [1]);
  assert.equal(counts.size, 0);
});
