import type { PullRequestListPage } from "../../pull-requests/pull-request-link.ts";
import type { PullRequestThread } from "../../pull-requests/review-requests.ts";
import type { PullRequestsResponse } from "../../core/ado-client.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { watchPullRequestList } from "./pr-list-watch.ts";

const ACTIVE_LIST: PullRequestListPage = {
  project: "project",
  repository: "repo",
  status: "active",
};

test("each list and tab is its own page", () => {
  const client = {
    getPullRequestThreads: async (): Promise<PullRequestThread[]> => [],
    getPullRequests: async (): Promise<PullRequestsResponse> => ({
      pullRequests: [],
      retryAfterSeconds: null,
    }),
  };
  const active = watchPullRequestList(client, ACTIVE_LIST, () => []);
  const completed = watchPullRequestList(client, { ...ACTIVE_LIST, status: "completed" }, () => []);
  assert.notEqual(active.key, completed.key);
  assert.equal(active.key, watchPullRequestList(client, { ...ACTIVE_LIST }, () => []).key);
});

test("compares the fetched list with the pull requests on screen", async () => {
  let title = "Title";
  const requestedLists: PullRequestListPage[] = [];
  const client = {
    getPullRequestThreads: async (): Promise<PullRequestThread[]> => [],
    async getPullRequests(listPage: PullRequestListPage): Promise<PullRequestsResponse> {
      requestedLists.push(listPage);
      return {
        pullRequests: [
          { pullRequestId: 1, title },
          { pullRequestId: 2, title: "Other" },
        ],
        retryAfterSeconds: 7,
      };
    },
  };
  let onScreenIds = [2];
  const page = watchPullRequestList(client, ACTIVE_LIST, () => onScreenIds);

  const loaded = await page.fetchSnapshot();
  assert.equal(loaded.retryAfterSeconds, 7);
  assert.deepEqual(requestedLists, [ACTIVE_LIST]);

  title = "New title";
  const current = await page.fetchSnapshot();
  assert.equal(
    page.hasChanged(loaded.snapshot, current.snapshot),
    false,
    "pull request 1 is not on screen",
  );
  onScreenIds = [1, 2];
  assert.equal(page.hasChanged(loaded.snapshot, current.snapshot), true);
});

test("a new comment on a pull request on screen is a change", async () => {
  const threads: PullRequestThread[] = [];
  const client = {
    getPullRequestThreads: async (): Promise<PullRequestThread[]> => [...threads],
    getPullRequests: async (): Promise<PullRequestsResponse> => ({
      pullRequests: [
        { pullRequestId: 1, repository: { name: "repo", project: { name: "project" } } },
      ],
      retryAfterSeconds: null,
    }),
  };
  const page = watchPullRequestList(client, ACTIVE_LIST, () => [1]);
  const shown = await page.fetchSnapshot();

  threads.push({ comments: [{ commentType: "text" }], id: 1 });
  const current = await page.fetchSnapshot();

  assert.equal(page.hasChanged(shown.snapshot, current.snapshot), true);
});
