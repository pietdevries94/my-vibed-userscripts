// The comment counts of the listed pull requests on screen, from their threads, one request per
// pull request, as Azure DevOps fetches them for its own rows.
import type { CommentCount } from "../../pull-requests/comment-count.ts";
import type { ListedPullRequest } from "./pr-list-changes.ts";
import type { ReviewRequests } from "../../pull-requests/review-requests.ts";
import { countComments } from "../../pull-requests/comment-count.ts";

/** Counts by pull request id. A pull request whose repository the list does not name gets none. */
async function fetchCommentCounts(
  client: Pick<ReviewRequests, "getPullRequestThreads">,
  pullRequests: ListedPullRequest[],
  onScreenPullRequestIds: number[],
): Promise<Map<number, CommentCount>> {
  const onScreen = new Set(onScreenPullRequestIds);
  const counted = await Promise.all(
    pullRequests
      .filter(({ pullRequestId }) => onScreen.has(pullRequestId))
      .flatMap(({ pullRequestId, repository }) =>
        repository?.name === undefined || repository.project?.name === undefined
          ? []
          : [{ project: repository.project.name, pullRequestId, repository: repository.name }],
      )
      .map(async (pullRequest) => {
        const threads = await client.getPullRequestThreads(pullRequest);
        return [pullRequest.pullRequestId, countComments(threads)] as const;
      }),
  );
  return new Map(counted);
}

export { fetchCommentCounts };
