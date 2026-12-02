// The requests for the pull requests assigned to a reviewer, as the "Assigned to me" card lists
// them, and for those a user created, as the "Created by me" card lists them.
import type { AdoClientOptions } from "../core/ado-request.ts";
import type { ListedPullRequest } from "../features/reload-on-changes/pr-list-changes.ts";
import { getJson } from "../core/ado-request.ts";

const MAX_ASSIGNED_PULL_REQUESTS = 200;

interface MyPullRequestsResponse {
  pullRequests: ListedPullRequest[];
  /** Set when Azure DevOps asks the caller to slow down. */
  retryAfterSeconds: number | null;
}

interface MyPullRequestRequests {
  /** Active pull requests with this reviewer, in one repository, or across the organisation when null. */
  getPullRequestsAssignedTo: (
    reviewerId: string,
    repository: { project: string; repository: string } | null,
  ) => Promise<MyPullRequestsResponse>;
  /** Active pull requests this user created, across the organisation. */
  getPullRequestsCreatedBy: (creatorId: string) => Promise<MyPullRequestsResponse>;
}

function pullRequestsPath(repository: { project: string; repository: string } | null): string {
  if (repository === null) {
    return "/_apis/git/pullrequests";
  }
  return `/${encodeURIComponent(repository.project)}/_apis/git/repositories/${encodeURIComponent(repository.repository)}/pullrequests`;
}

/** The active pull requests that match one search criterion, such as `reviewerId`. */
async function getActivePullRequests(
  options: AdoClientOptions,
  repository: { project: string; repository: string } | null,
  [criterion, value]: [string, string],
): Promise<MyPullRequestsResponse> {
  const { body, retryAfterSeconds } = await getJson(
    options,
    `${pullRequestsPath(repository)}?searchCriteria.${criterion}=${encodeURIComponent(value)}` +
      `&searchCriteria.status=active&$top=${MAX_ASSIGNED_PULL_REQUESTS}&api-version=7.1`,
  );
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Azure DevOps responses are trusted and not checked
  return { pullRequests: body.value as ListedPullRequest[], retryAfterSeconds };
}

function createMyPullRequestRequests(options: AdoClientOptions): MyPullRequestRequests {
  return {
    getPullRequestsAssignedTo: async (reviewerId, repository) =>
      getActivePullRequests(options, repository, ["reviewerId", reviewerId]),
    getPullRequestsCreatedBy: async (creatorId) =>
      getActivePullRequests(options, null, ["creatorId", creatorId]),
  };
}

export type { MyPullRequestRequests, MyPullRequestsResponse };
export { createMyPullRequestRequests };
