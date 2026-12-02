const CARD_SELECTOR = ".wit-card[data-itemid]";

/** A work item on a board, from the work items REST API. */
interface BoardWorkItem {
  id: number;
  /** Goes up by one with every change to the work item, a move on the board included. */
  rev: number;
  changedById: string | null;
}

function isBoardLocation(location: { pathname: string }): boolean {
  return location.pathname.includes("/_boards/board/");
}

function findBoardCardIds(root: ParentNode): number[] {
  const ids = new Set<number>();
  for (const card of root.querySelectorAll<HTMLElement>(CARD_SELECTOR)) {
    const id = Number(card.dataset.itemid);
    if (Number.isInteger(id) && id > 0) {
      ids.add(id);
    }
  }
  return [...ids];
}

export type { BoardWorkItem };
export { findBoardCardIds, isBoardLocation };
