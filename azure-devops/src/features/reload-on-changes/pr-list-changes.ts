import type { CommentCount } from "../../pull-requests/comment-count.ts";
import type { Reviewer } from "../../pull-requests/reviewers.ts";

/** The fields of a pull request that the list page shows. From the Git pull requests REST API. */
interface ListedPullRequest {
  pullRequestId: number;
  title?: string;
  isDraft?: boolean;
  status?: string;
  targetRefName?: string;
  reviewers?: Reviewer[];
  lastMergeSourceCommit?: { commitId?: string };
  autoCompleteSetBy?: { id?: string };
  repository?: { name?: string; project?: { name?: string } };
}

/** What a row showed: its fields, and its comment count when the check fetched it. */
interface ShownRow {
  fields: string;
  comments: string | null;
}

/** What the list showed at one moment, by pull request id. */
type PullRequestListSnapshot = Map<number, ShownRow>;

function commentTextOf(count: CommentCount | undefined): string | null {
  return count === undefined ? null : `${count.active}/${count.total}`;
}

function snapshotOf(
  pullRequests: ListedPullRequest[],
  commentCounts: ReadonlyMap<number, CommentCount> = new Map(),
): PullRequestListSnapshot {
  return new Map(
    pullRequests.map((pullRequest) => [
      pullRequest.pullRequestId,
      {
        comments: commentTextOf(commentCounts.get(pullRequest.pullRequestId)),
        fields: JSON.stringify([
          pullRequest.title,
          pullRequest.isDraft,
          pullRequest.status,
          pullRequest.targetRefName,
          pullRequest.lastMergeSourceCommit?.commitId,
          pullRequest.autoCompleteSetBy?.id,
          (pullRequest.reviewers ?? [])
            .map((reviewer) => `${reviewer.id}:${reviewer.vote}:${reviewer.isRequired ?? false}`)
            .toSorted(),
        ]),
      },
    ]),
  );
}

/** True when the row shows other fields, or another comment count while both are known. */
function hasRowChanged(before: ShownRow, after: ShownRow): boolean {
  const isCommentCountKnown = before.comments !== null && after.comments !== null;
  return (
    before.fields !== after.fields || (isCommentCountKnown && before.comments !== after.comments)
  );
}

/**
 * True when a pull request was added to or removed from the list, or when a
 * pull request on screen changed, its comment count included. Changes to pull requests that are not on
 * screen (another tab's, or below the fold of a long list) do not count.
 */
function hasListChanged(
  before: PullRequestListSnapshot,
  after: PullRequestListSnapshot,
  onScreenPullRequestIds: Iterable<number>,
): boolean {
  const isAddedOrRemoved =
    before.size !== after.size ||
    [...before.keys()].some((pullRequestId) => !after.has(pullRequestId));
  return (
    isAddedOrRemoved ||
    [...onScreenPullRequestIds].some((pullRequestId) => {
      const shown = before.get(pullRequestId);
      const current = after.get(pullRequestId);
      return shown !== undefined && current !== undefined && hasRowChanged(shown, current);
    })
  );
}

export type { ListedPullRequest, PullRequestListSnapshot };
export { hasListChanged, snapshotOf };
