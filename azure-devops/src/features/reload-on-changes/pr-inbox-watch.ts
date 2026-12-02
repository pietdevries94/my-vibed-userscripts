import { hasListChanged, snapshotOf } from "./pr-list-changes.ts";
import type { AdoClient } from "../../core/ado-client.ts";
import type { PullRequestListSnapshot } from "./pr-list-changes.ts";
import type { WatchedPage } from "./page-refresher.ts";
import { fetchCommentCounts } from "./comment-counts.ts";

type InboxClient = Pick<
  AdoClient,
  | "getAuthenticatedUserId"
  | "getPullRequestThreads"
  | "getPullRequestsAssignedTo"
  | "getPullRequestsCreatedBy"
>;

/** The longest wait Azure DevOps asked for, or null when it asked for none. */
function longestWait(waits: (number | null)[]): number | null {
  const asked = waits.filter((wait) => wait !== null);
  return asked.length === 0 ? null : Math.max(...asked);
}

/**
 * Watches the pull request inbox: the pull requests assigned to the user and those the user
 * created, across the organisation, comments included.
 */
export function watchPullRequestInbox(
  client: InboxClient,
  onScreenPullRequestIds: () => number[],
): WatchedPage<PullRequestListSnapshot> {
  return {
    async fetchSnapshot() {
      const userId = await client.getAuthenticatedUserId();
      if (userId === null) {
        throw new Error("Azure DevOps did not tell who the user is");
      }
      const [assigned, created] = await Promise.all([
        client.getPullRequestsAssignedTo(userId, null),
        client.getPullRequestsCreatedBy(userId),
      ]);
      const pullRequests = [...assigned.pullRequests, ...created.pullRequests];
      const commentCounts = await fetchCommentCounts(
        client,
        pullRequests,
        onScreenPullRequestIds(),
      );
      return {
        retryAfterSeconds: longestWait([assigned.retryAfterSeconds, created.retryAfterSeconds]),
        snapshot: snapshotOf(pullRequests, commentCounts),
      };
    },
    hasChanged: (shown, current) => hasListChanged(shown, current, onScreenPullRequestIds()),
    isReady: () => onScreenPullRequestIds().length > 0,
    key: "pull-request-inbox",
  };
}
