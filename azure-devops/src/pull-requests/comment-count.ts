// A pull request's comment count, as Azure DevOps shows it on its list rows: the number of
// comment threads, and how many of them are still active.
import type { PullRequestThread } from "./review-requests.ts";

interface CommentCount {
  active: number;
  total: number;
}

const TEXT_COMMENT_TYPE = "text";
const ACTIVE_STATUSES = new Set(["active", "pending"]);

function countComments(threads: PullRequestThread[]): CommentCount {
  const commentThreads = threads.filter(
    ({ comments, isDeleted }) =>
      isDeleted !== true &&
      (comments ?? []).some(
        ({ commentType, isDeleted: isCommentDeleted }) =>
          commentType === TEXT_COMMENT_TYPE && isCommentDeleted !== true,
      ),
  );
  const active = commentThreads.filter(({ status }) => ACTIVE_STATUSES.has(status ?? "")).length;
  return { active, total: commentThreads.length };
}

export type { CommentCount };
export { countComments };
