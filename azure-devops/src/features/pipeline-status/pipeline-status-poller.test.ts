import {
  FAILED_REQUEST_RETRY_MS,
  IN_PROGRESS_POLL_INTERVAL_MS,
  SETTLED_POLL_INTERVAL_MS,
  createPipelineStatusPoller,
} from "./pipeline-status-poller.ts";
import type { AdoClient } from "../../core/ado-client.ts";
import { AdoRequestError } from "../../core/ado-client.ts";
import { BUILD_POLICY_TYPE_ID } from "../../pipeline/pipeline-status.ts";
import type { MyPullRequestRequests } from "../../pull-requests/my-pull-request-requests.ts";
import type { PipelineStatusPoller } from "./pipeline-status-poller.ts";
import type { PolicyEvaluation } from "../../pipeline/pipeline-status.ts";
import type { ShownStatus } from "../../pipeline/pipeline-status-icon.ts";
import type { WorkItemRequests } from "../../core/work-item-requests.ts";
import assert from "node:assert/strict";
import { test } from "node:test";

const buildEvaluation = (status: string): PolicyEvaluation => ({
  configuration: { isBlocking: true, type: { id: BUILD_POLICY_TYPE_ID } },
  context: { buildId: 1 },
  status,
});

type Respond = (pullRequestId: number) => {
  evaluations: PolicyEvaluation[];
  retryAfterSeconds: number | null;
};

interface FakeList {
  clock: number;
  fetchedIds: number[];
  listedIds: number[];
  respond: Respond;
  shown: Map<number, ShownStatus>;
}

async function notUsedByThePoller(): Promise<never> {
  throw new Error("not used by the pipeline status poller");
}

const UNUSED_REVIEW_REQUESTS = {
  createPullRequestThread: notUsedByThePoller,
  getIterationChanges: notUsedByThePoller,
  getPullRequestCreationDate: notUsedByThePoller,
  getPullRequestIterationIds: notUsedByThePoller,
  getPullRequestStatus: notUsedByThePoller,
  getPullRequestThreads: notUsedByThePoller,
  setPullRequestVote: notUsedByThePoller,
};

const UNUSED_MY_PULL_REQUEST_REQUESTS: MyPullRequestRequests = {
  getPullRequestsAssignedTo: notUsedByThePoller,
  getPullRequestsCreatedBy: notUsedByThePoller,
};

const UNUSED_WORK_ITEM_REQUESTS: WorkItemRequests = {
  getPullRequestWorkItemIds: notUsedByThePoller,
  getWorkItemTitle: notUsedByThePoller,
  getWorkItemUpdates: notUsedByThePoller,
  getWorkItems: notUsedByThePoller,
};

function pollerOnFakeList(pullRequestIds: number[]): {
  list: FakeList;
  poller: PipelineStatusPoller;
} {
  const list: FakeList = {
    clock: 0,
    fetchedIds: [] as number[],
    listedIds: pullRequestIds,
    respond: (
      _pullRequestId: number,
    ): { evaluations: PolicyEvaluation[]; retryAfterSeconds: number | null } => ({
      evaluations: [buildEvaluation("approved")],
      retryAfterSeconds: null,
    }),
    shown: new Map<number, ShownStatus>(),
  };
  const client: AdoClient = {
    ...UNUSED_REVIEW_REQUESTS,
    ...UNUSED_WORK_ITEM_REQUESTS,
    ...UNUSED_MY_PULL_REQUEST_REQUESTS,
    addPullRequestReviewer: notUsedByThePoller,
    cancelBuild: notUsedByThePoller,
    getAuthenticatedUserId: notUsedByThePoller,
    getBuildPipeline: notUsedByThePoller,
    async getPolicyEvaluations({ pullRequestId }) {
      list.fetchedIds.push(pullRequestId);
      return list.respond(pullRequestId);
    },
    getPullRequestBuilds: notUsedByThePoller,
    getPullRequestReviewers: notUsedByThePoller,
    getPullRequests: notUsedByThePoller,
    getTimeline: notUsedByThePoller,
    requeuePolicyEvaluation: notUsedByThePoller,
    saveTheme: notUsedByThePoller,
    searchIdentities: notUsedByThePoller,
  };
  const poller = createPipelineStatusPoller<number>({
    client,
    findRows: () =>
      list.listedIds.map((pullRequestId) => ({
        pullRequest: { project: "project", pullRequestId, repository: "repo" },
        row: pullRequestId,
      })),
    now: () => list.clock,
    showStatus: (row, _pullRequestId, status) => {
      list.shown.set(row, status);
    },
  });
  return { list, poller };
}

const respondWithBuild =
  (status: string): Respond =>
  () => ({
    evaluations: [buildEvaluation(status)],
    retryAfterSeconds: null,
  });

test("fetches and shows the status of every listed pull request", async () => {
  const { list, poller } = pollerOnFakeList([1, 2]);
  await poller.sync();
  assert.deepEqual(list.fetchedIds, [1, 2]);
  assert.deepEqual(
    [...list.shown],
    [
      [1, "succeeded"],
      [2, "succeeded"],
    ],
  );
});

test("a settled pull request is fetched again after the settled interval", async () => {
  const { list, poller } = pollerOnFakeList([1]);
  await poller.sync();
  list.clock = SETTLED_POLL_INTERVAL_MS - 1;
  await poller.sync();
  assert.equal(list.fetchedIds.length, 1);
  list.clock = SETTLED_POLL_INTERVAL_MS;
  await poller.sync();
  assert.equal(list.fetchedIds.length, 2);
});

test("a new run on a settled pull request shows within 30 seconds", async () => {
  const { list, poller } = pollerOnFakeList([1]);
  await poller.sync();
  list.respond = respondWithBuild("running");
  list.clock = 30_000;
  await poller.sync();
  assert.equal(list.shown.get(1), "running");
});

test("a running pull request is fetched again sooner and the shown status follows", async () => {
  const { list, poller } = pollerOnFakeList([1]);
  list.respond = respondWithBuild("running");
  await poller.sync();
  assert.equal(list.shown.get(1), "running");

  list.respond = respondWithBuild("approved");
  list.clock = IN_PROGRESS_POLL_INTERVAL_MS;
  await poller.sync();
  assert.equal(list.shown.get(1), "succeeded");
});

test("a row shows a skeleton until its status arrives", async () => {
  const { list, poller } = pollerOnFakeList([1, 2]);
  const shownWhileFetching: (ShownStatus | undefined)[] = [];
  list.respond = (pullRequestId): ReturnType<Respond> => {
    if (pullRequestId === 1) {
      shownWhileFetching.push(list.shown.get(1), list.shown.get(2));
    }
    return { evaluations: [buildEvaluation("approved")], retryAfterSeconds: null };
  };
  await poller.sync();
  assert.deepEqual(shownWhileFetching, ["loading", "loading"]);
  assert.deepEqual(
    [...list.shown],
    [
      [1, "succeeded"],
      [2, "succeeded"],
    ],
  );
});

test("a pull request listed twice is fetched once", async () => {
  const { list, poller } = pollerOnFakeList([1, 1]);
  await poller.sync();
  assert.deepEqual(list.fetchedIds, [1]);
});

test("a row that appears later gets the status already fetched", async () => {
  const { list, poller } = pollerOnFakeList([1]);
  await poller.sync();
  list.shown.clear();
  await poller.sync();
  assert.equal(list.shown.get(1), "succeeded");
  assert.equal(list.fetchedIds.length, 1);
});

test("a failed request keeps the shown status and is retried later", async () => {
  const { list, poller } = pollerOnFakeList([1]);
  list.respond = respondWithBuild("running");
  await poller.sync();

  list.respond = (): never => {
    throw new AdoRequestError(500, null);
  };
  list.clock = IN_PROGRESS_POLL_INTERVAL_MS;
  await poller.sync();
  assert.equal(list.shown.get(1), "running");

  list.clock += FAILED_REQUEST_RETRY_MS - 1;
  await poller.sync();
  assert.equal(list.fetchedIds.length, 2);
  list.clock += 1;
  await poller.sync();
  assert.equal(list.fetchedIds.length, 3);
});

test("a pull request that never loaded shows a grey circle", async () => {
  const { list, poller } = pollerOnFakeList([1]);
  list.respond = (): never => {
    throw new AdoRequestError(403, null);
  };
  await poller.sync();
  assert.equal(list.shown.get(1), "none");
});

test("Retry-After pauses all requests", async () => {
  const { list, poller } = pollerOnFakeList([1, 2]);
  list.respond = (): ReturnType<Respond> => ({
    evaluations: [buildEvaluation("approved")],
    retryAfterSeconds: 20,
  });
  await poller.sync();
  assert.deepEqual(list.fetchedIds, [1]);

  list.clock = 19_999;
  await poller.sync();
  assert.deepEqual(list.fetchedIds, [1]);
  list.clock = 20_000;
  list.respond = respondWithBuild("approved");
  await poller.sync();
  assert.deepEqual(list.fetchedIds, [1, 2]);
});

test("overlapping syncs do not fetch twice", async () => {
  const { list, poller } = pollerOnFakeList([1]);
  await Promise.all([poller.sync(), poller.sync()]);
  assert.deepEqual(list.fetchedIds, [1]);
});
