import { hasListChanged, snapshotOf } from "./pr-list-changes.ts";
import type { AdoClient } from "../../core/ado-client.ts";
import type { PullRequestListPage } from "../../pull-requests/pull-request-link.ts";
import type { PullRequestListSnapshot } from "./pr-list-changes.ts";
import type { WatchedPage } from "./page-refresher.ts";
import { fetchCommentCounts } from "./comment-counts.ts";

/** Watches a repository pull request list for added, removed and changed pull requests, comments included. */
export function watchPullRequestList(
  client: Pick<AdoClient, "getPullRequests" | "getPullRequestThreads">,
  listPage: PullRequestListPage,
  onScreenPullRequestIds: () => number[],
): WatchedPage<PullRequestListSnapshot> {
  return {
    async fetchSnapshot() {
      const { pullRequests, retryAfterSeconds } = await client.getPullRequests(listPage);
      const commentCounts = await fetchCommentCounts(
        client,
        pullRequests,
        onScreenPullRequestIds(),
      );
      return { retryAfterSeconds, snapshot: snapshotOf(pullRequests, commentCounts) };
    },
    hasChanged: (shown, current) => hasListChanged(shown, current, onScreenPullRequestIds()),
    isReady: () => onScreenPullRequestIds().length > 0,
    key: `pull-request-list:${JSON.stringify(listPage)}`,
  };
}
