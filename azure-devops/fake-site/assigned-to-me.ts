// The pull requests assigned to me on the pull request lists, as the capture recorded them
// with my votes and the changes the actions made, and my user id there. The capture of the list
// page decides both. The captures hold no "Created by me" pull requests: that list is empty.
import type { FakeRequest, FakeResponse } from "../../shared/dev/fake-site/server.ts";
import { currentPullRequest } from "./state.ts";
import { jsonResponse } from "../../shared/dev/fake-site/server.ts";
import { pullRequestPageData } from "./data.ts";

const LIST_PAGE_PATH = /\/(?:pullrequests|_pulls)$/u;

function isAssignedToMeRequest(request: FakeRequest): boolean {
  return request.url.searchParams.has("searchCriteria.reviewerId");
}

function isCreatedByMeRequest(request: FakeRequest): boolean {
  return request.url.searchParams.has("searchCriteria.creatorId");
}

/** The captured user id, for a request from a pull request list whose capture has one. */
function listUserId(request: FakeRequest): string | null {
  const refererPath = request.refererPath ?? "";
  if (!LIST_PAGE_PATH.test(refererPath)) {
    return null;
  }
  const page = refererPath.endsWith("/_pulls") ? "pr-inbox" : "pr-list";
  return pullRequestPageData(page).data.assignedToMe?.authenticatedUserId ?? null;
}

function assignedToMeResponse(page: "pr-list" | "pr-inbox"): FakeResponse {
  const captured = pullRequestPageData(page).data.assignedToMe?.pullRequests ?? [];
  const value = captured.map((pullRequest) => currentPullRequest(pullRequest));
  return jsonResponse({ count: value.length, value });
}

export { assignedToMeResponse, isAssignedToMeRequest, isCreatedByMeRequest, listUserId };
