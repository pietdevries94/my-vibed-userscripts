// Hides the draft pull requests in the lists, and the work item groups that only hold drafts.
// style.css hides what carries the attributes.
import { isDraftRow } from "../../pull-requests/pr-list.ts";

const LIST_SELECTOR = "table.repos-pr-list > tbody";
const PULL_REQUEST_ROW_SELECTOR = 'a.bolt-table-row[href*="/pullrequest/"]';
const GROUP_ROW_CLASS = "fix-ado-work-item-group";
const HIDDEN_DRAFT_ATTRIBUTE = "data-fix-ado-hidden-draft";
const ONLY_DRAFTS_ATTRIBUTE = "data-fix-ado-only-drafts";

/** Sets or removes an attribute, only on a change, so the page's own observers stay quiet. */
function setFlagAttribute(element: Element, name: string, isSet: boolean): void {
  if (element.hasAttribute(name) !== isSet) {
    element.toggleAttribute(name, isSet);
  }
}

/** Hides the group rows above only hidden pull requests, and shows the others. */
function showGroupsWithOnlyDrafts(list: Element, isHidden: boolean): void {
  let group: Element | null = null;
  let isOnlyDrafts = true;
  const close = (): void => {
    if (group !== null) {
      setFlagAttribute(group, ONLY_DRAFTS_ATTRIBUTE, isHidden && isOnlyDrafts);
    }
  };
  for (const child of list.children) {
    if (child.classList.contains(GROUP_ROW_CLASS)) {
      close();
      group = child;
      isOnlyDrafts = true;
    } else if (
      child.matches(PULL_REQUEST_ROW_SELECTOR) &&
      !child.hasAttribute(HIDDEN_DRAFT_ATTRIBUTE)
    ) {
      isOnlyDrafts = false;
    }
  }
  close();
}

/** Hides or shows the drafts in every list on the page. Gives how many it hides. */
function showDraftsHidden(document: Document, isHidden: boolean): number {
  let hiddenCount = 0;
  for (const list of document.querySelectorAll(LIST_SELECTOR)) {
    for (const row of list.querySelectorAll<HTMLElement>(`:scope > ${PULL_REQUEST_ROW_SELECTOR}`)) {
      const isRowHidden = isHidden && isDraftRow(row);
      setFlagAttribute(row, HIDDEN_DRAFT_ATTRIBUTE, isRowHidden);
      hiddenCount += isRowHidden ? 1 : 0;
    }
    showGroupsWithOnlyDrafts(list, isHidden);
  }
  return hiddenCount;
}

export { showDraftsHidden };
