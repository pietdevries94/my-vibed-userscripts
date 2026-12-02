// What the fake site's actions change, on top of the captured pages: build statuses,
// pull request changes and required reviewers.
import { addedCommentThreads, commentActions } from "./list-comments.ts";
import { currentIsDraft, draftActions, draftChanges } from "./drafts.ts";
import { overviewVariantActions, resetOverviewVariants } from "./overview-variants.ts";
import { resetStarredReviewers, starredReviewerActions } from "./starred-reviewers.ts";
import {
  showCapture,
  showDefaultCaptures,
  showFilesCapture,
  showPullRequestCapture,
} from "./data.ts";
import { BUILD_POLICY_TYPE_ID } from "../src/pipeline/pipeline-status.ts";
import type { FakeSiteAction } from "../../shared/dev/fake-site/server.ts";
import type { ListedPullRequest } from "../src/features/reload-on-changes/pr-list-changes.ts";
import type { PolicyEvaluation } from "../src/pipeline/pipeline-status.ts";
import { addedReviewers } from "./reviewers.ts";
import { reviewActions } from "./review.ts";

/** Build statuses the set-build-status action takes, besides "reset". */
const BUILD_STATUSES = [
  "queued",
  "notStarted",
  "running",
  "approved",
  "rejected",
  "broken",
  "expired",
];

const buildStatuses = new Map<string, string>();
const pullRequestRevisions = new Map<number, number>();
const requiredReviewers = new Map<number, Set<number>>();
let isNewestRunCancelling = false;

function buildStatusKey(page: string, pullRequestId: string): string {
  return `${page}:${pullRequestId}`;
}

/** A build evaluation with the given status. "notStarted" is queued without a build; "expired" is approved but expired. */
function withBuildStatus(evaluation: PolicyEvaluation, status: string): PolicyEvaluation {
  if (evaluation.configuration.type.id !== BUILD_POLICY_TYPE_ID) {
    return evaluation;
  }
  const buildId = status === "notStarted" ? null : (evaluation.context?.buildId ?? 1);
  const shownStatus = { expired: "approved", notStarted: "queued" }[status] ?? status;
  return {
    ...evaluation,
    context: {
      ...evaluation.context,
      buildId: buildId ?? undefined,
      isExpired: status === "expired",
    },
    status: shownStatus,
  };
}

/** The evaluations of a pull request, with the build status an action set. */
function currentEvaluations(
  page: string,
  pullRequestId: string,
  captured: PolicyEvaluation[],
): PolicyEvaluation[] {
  const status = buildStatuses.get(buildStatusKey(page, pullRequestId));
  return status === undefined
    ? captured
    : captured.map((evaluation) => withBuildStatus(evaluation, status));
}

/** A listed pull request with the changes and required reviewers the actions made. */
function currentPullRequest(pullRequest: ListedPullRequest): ListedPullRequest {
  const current = { ...structuredClone(pullRequest), isDraft: currentIsDraft(pullRequest) };
  const required = requiredReviewers.get(pullRequest.pullRequestId) ?? new Set<number>();
  for (const [index, reviewer] of (current.reviewers ?? []).entries()) {
    if (required.has(index)) {
      reviewer.isRequired = true;
    }
  }
  const revision = pullRequestRevisions.get(pullRequest.pullRequestId);
  if (revision !== undefined) {
    current.lastMergeSourceCommit = { commitId: `fake-commit-${revision}` };
  }
  return current;
}

/** The captured runs of a pull request; the newest is still cancelling after the cancelling-run action. */
function currentBuilds(builds: unknown[]): unknown[] {
  if (!isNewestRunCancelling || builds.length === 0) {
    return builds;
  }
  const [newest, ...older] = builds;
  if (typeof newest !== "object" || newest === null) {
    return builds;
  }
  return [{ ...newest, result: undefined, status: "cancelling" }, ...older];
}

function numberParameter(query: URLSearchParams, name: string): number {
  const value = Number(query.get(name));
  if (!Number.isInteger(value)) {
    throw new TypeError(`${name} must be a whole number`);
  }
  return value;
}

function setBuildStatus(query: URLSearchParams): unknown {
  const key = buildStatusKey(query.get("page") ?? "pr-list", query.get("pullRequestId") ?? "");
  const status = query.get("status") ?? "";
  if (status === "reset") {
    buildStatuses.delete(key);
  } else if (BUILD_STATUSES.includes(status)) {
    buildStatuses.set(key, status);
  } else {
    throw new TypeError(`status must be reset or one of ${BUILD_STATUSES.join(", ")}`);
  }
  return Object.fromEntries(buildStatuses);
}

function changePullRequest(query: URLSearchParams): unknown {
  const pullRequestId = numberParameter(query, "pullRequestId");
  pullRequestRevisions.set(pullRequestId, (pullRequestRevisions.get(pullRequestId) ?? 0) + 1);
  return Object.fromEntries(pullRequestRevisions);
}

function toggleRequiredReviewer(query: URLSearchParams): unknown {
  const pullRequestId = numberParameter(query, "pullRequestId");
  const index = numberParameter(query, "index");
  const required = requiredReviewers.get(pullRequestId) ?? new Set<number>();
  if (!required.delete(index)) {
    required.add(index);
  }
  requiredReviewers.set(pullRequestId, required);
  return Object.fromEntries([...requiredReviewers].map(([id, indexes]) => [id, [...indexes]]));
}

function reset(): unknown {
  for (const changes of [
    addedCommentThreads,
    buildStatuses,
    draftChanges,
    pullRequestRevisions,
    requiredReviewers,
  ]) {
    changes.clear();
  }
  addedReviewers.length = 0;
  isNewestRunCancelling = false;
  showDefaultCaptures();
  resetOverviewVariants();
  resetStarredReviewers();
  showPullRequestCapture("");
  showFilesCapture("");
  return "reset";
}

/** The actions on the pull request lists. */
function pullRequestListActions(): FakeSiteAction[] {
  return [
    {
      description: `The build status of a pull request on a page (pr-list or pr-inbox): ${BUILD_STATUSES.join(", ")}, or reset.`,
      example: "page=pr-list&pullRequestId=1001&status=running",
      name: "set-build-status",
      run: setBuildStatus,
    },
    {
      description:
        "A new commit on a listed pull request, on the repository list and in the inbox.",
      example: "pullRequestId=1001",
      name: "change-pull-request",
      run: changePullRequest,
    },
    {
      description: "Makes a reviewer of a listed pull request required, or optional again.",
      example: "pullRequestId=1002&index=1",
      name: "toggle-required-reviewer",
      run: toggleRequiredReviewer,
    },
    ...draftActions,
    ...commentActions,
  ];
}

/** The actions that show another capture as a page. */
function captureActions(): FakeSiteAction[] {
  return [
    {
      description:
        "Shows another capture as the pull request page: reviewers, reviewers-add, reviewers-search, split-menu, or warnings (the default).",
      example: "name=reviewers",
      name: "show-pull-request-capture",
      run: (query) => showPullRequestCapture(query.get("name") ?? ""),
    },
    {
      description:
        "Shows another capture as the Files tab: side-by-side-pending, single-file-composer, composer-left, reply-open, plain (the capture without a name), or composer (the default).",
      example: "name=side-by-side-pending",
      name: "show-files-capture",
      run: (query) => showFilesCapture(query.get("name") ?? ""),
    },
    {
      description:
        "Shows a named capture as any page, such as page=pr-list&name=win98 for pr-list-win98. Without a name the page shows its default capture.",
      example: "page=pr-list&name=win98",
      name: "show-capture",
      run: (query) => showCapture(query.get("page"), query.get("name") ?? ""),
    },
  ];
}

function actions(): FakeSiteAction[] {
  return [
    ...pullRequestListActions(),
    {
      description:
        "The pull request's newest pipeline run is being cancelled (on=1), or not (on=0).",
      example: "on=1",
      name: "cancelling-run",
      run: (query) => {
        isNewestRunCancelling = query.get("on") === "1";
        return { isNewestRunCancelling };
      },
    },
    ...captureActions(),
    ...overviewVariantActions,
    ...starredReviewerActions,
    {
      description: "The reviewers the script added, with required or optional.",
      example: "",
      name: "added-reviewers",
      run: () => addedReviewers,
    },
    ...reviewActions,
    { description: "Undoes every action.", example: "", name: "reset", run: reset },
  ];
}

export { draftPillScript } from "./drafts.ts";
export { actions, currentBuilds, currentEvaluations, currentPullRequest };
