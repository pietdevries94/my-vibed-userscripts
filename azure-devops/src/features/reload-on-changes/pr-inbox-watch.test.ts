import type { ListedPullRequest } from "./pr-list-changes.ts";
import type { MyPullRequestsResponse } from "../../pull-requests/my-pull-request-requests.ts";
import type { PullRequestThread } from "../../pull-requests/review-requests.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { watchPullRequestInbox } from "./pr-inbox-watch.ts";

interface FakeServer {
  threads: PullRequestThread[];
  assigned: ListedPullRequest[];
  created: ListedPullRequest[];
  userId: string | null;
  requests: string[];
}

function response(
  pullRequests: ListedPullRequest[],
  retryAfterSeconds: number | null,
): MyPullRequestsResponse {
  return { pullRequests, retryAfterSeconds };
}

function fakeClient(server: FakeServer): Parameters<typeof watchPullRequestInbox>[0] {
  return {
    getAuthenticatedUserId: async () => server.userId,
    getPullRequestThreads: async () => [...server.threads],
    async getPullRequestsAssignedTo(reviewerId, repository) {
      server.requests.push(`assigned ${reviewerId} ${JSON.stringify(repository)}`);
      return response(server.assigned, 3);
    },
    async getPullRequestsCreatedBy(creatorId) {
      server.requests.push(`created ${creatorId}`);
      return response(server.created, 9);
    },
  };
}

function inboxServer(): FakeServer {
  return {
    assigned: [{ pullRequestId: 1, repository: { name: "repo", project: { name: "project" } } }],
    created: [{ pullRequestId: 2, title: "Mine" }],
    requests: [],
    threads: [],
    userId: "kestrel",
  };
}

test("fetches the user's assigned and created pull requests across the organisation", async () => {
  const server = inboxServer();
  const page = watchPullRequestInbox(fakeClient(server), () => []);

  const { snapshot, retryAfterSeconds } = await page.fetchSnapshot();

  assert.deepEqual(server.requests, ["assigned kestrel null", "created kestrel"]);
  assert.deepEqual([...snapshot.keys()], [1, 2]);
  assert.equal(retryAfterSeconds, 9, "the longest wait Azure DevOps asks for");
});

test("a change to an assigned or created pull request on screen is a change", async () => {
  const server = inboxServer();
  const page = watchPullRequestInbox(fakeClient(server), () => [1, 2]);
  const shown = await page.fetchSnapshot();

  server.created = [{ pullRequestId: 2, title: "Mine, renamed" }];
  const current = await page.fetchSnapshot();

  assert.equal(page.hasChanged(shown.snapshot, current.snapshot), true);
});

test("a pull request newly assigned to the user is a change", async () => {
  const server = inboxServer();
  const page = watchPullRequestInbox(fakeClient(server), () => [1, 2]);
  const shown = await page.fetchSnapshot();

  server.assigned = [...server.assigned, { pullRequestId: 3, title: "New" }];
  const current = await page.fetchSnapshot();

  assert.equal(page.hasChanged(shown.snapshot, current.snapshot), true);
});

test("fails while Azure DevOps does not tell who the user is", async () => {
  const server = inboxServer();
  server.userId = null;
  const page = watchPullRequestInbox(fakeClient(server), () => []);

  await assert.rejects(page.fetchSnapshot());
  assert.deepEqual(server.requests, []);
});

test("a new comment on a pull request on screen is a change", async () => {
  const server = inboxServer();
  const page = watchPullRequestInbox(fakeClient(server), () => [1]);
  const shown = await page.fetchSnapshot();

  server.threads = [{ comments: [{ commentType: "text" }], id: 1 }];
  const current = await page.fetchSnapshot();

  assert.equal(page.hasChanged(shown.snapshot, current.snapshot), true);
});
