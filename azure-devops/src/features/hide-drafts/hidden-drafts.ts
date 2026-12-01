// Hides the draft pull requests in the lists, and the work item groups that only hold drafts.
// style.css hides what carries the attributes. A banner above each card's list counts its hidden
// drafts.
import { isDraftRow } from "../../pull-requests/pr-list.ts";

const LIST_SELECTOR = "table.repos-pr-list > tbody";
const PULL_REQUEST_ROW_SELECTOR = 'a.bolt-table-row[href*="/pullrequest/"]';
const GROUP_ROW_CLASS = "fix-ado-work-item-group";
const HIDDEN_DRAFT_ATTRIBUTE = "data-fix-ado-hidden-draft";
const ONLY_DRAFTS_ATTRIBUTE = "data-fix-ado-only-drafts";
const CARD_SELECTOR = ".repos-pr-section-card";
const TABLE_CONTAINER_SELECTOR = ".bolt-table-container";
const BANNER_CLASS = "fix-ado-hidden-drafts-banner";
const COUNT_CLASS = "fix-ado-hidden-drafts-count";

/** The latest Show drafts callback per banner, so a click calls the one from the last sync. */
const onShowDraftsByBanner = new WeakMap<Element, () => void>();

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

/** "2 drafts hidden", or "1 draft hidden". */
const bannerText = (hiddenCount: number): string =>
  `${hiddenCount} ${hiddenCount === 1 ? "draft" : "drafts"} hidden`;

/** A banner: the count, then a Show drafts button in Azure DevOps's own button classes. */
function createBanner(document: Document): Element {
  const banner = Object.assign(document.createElement("div"), { className: BANNER_CLASS });
  const button = Object.assign(document.createElement("button"), {
    className: "bolt-button enabled bolt-focus-treatment",
    type: "button",
  });
  button.append(
    Object.assign(document.createElement("span"), {
      className: "bolt-button-text",
      textContent: "Show drafts",
    }),
  );
  button.addEventListener("click", () => {
    onShowDraftsByBanner.get(banner)?.();
  });
  banner.append(Object.assign(document.createElement("span"), { className: COUNT_CLASS }), button);
  return banner;
}

/** The card's banner, placed just above its list, added when missing. */
function bannerAbove(list: Element, shown: Element | null): Element {
  const banner = shown ?? createBanner(list.ownerDocument);
  if (banner.nextElementSibling !== list) {
    list.before(banner);
  }
  return banner;
}

/** "2 drafts hidden" in the banner. Only touches the DOM on a change. */
function showCount(banner: Element, hiddenCount: number): void {
  const count = banner.querySelector(`.${COUNT_CLASS}`);
  const text = bannerText(hiddenCount);
  if (count !== null && count.textContent !== text) {
    count.textContent = text;
  }
}

/** The banner above the card's list, counting its hidden drafts. None for none. */
function showBanner(card: Element, onShowDrafts: () => void): void {
  const shown = card.querySelector(`.${BANNER_CLASS}`);
  const hiddenCount = card.querySelectorAll(`[${HIDDEN_DRAFT_ATTRIBUTE}]`).length;
  const list = card.querySelector(TABLE_CONTAINER_SELECTOR);
  if (hiddenCount === 0 || list === null) {
    shown?.remove();
    return;
  }
  const banner = bannerAbove(list, shown);
  onShowDraftsByBanner.set(banner, onShowDrafts);
  showCount(banner, hiddenCount);
}

/**
 * Hides or shows the drafts in every list on the page, with a banner per card that hides some.
 * The banner's Show drafts button calls `onShowDrafts`.
 */
function showDraftsHidden(document: Document, isHidden: boolean, onShowDrafts: () => void): void {
  for (const list of document.querySelectorAll(LIST_SELECTOR)) {
    for (const row of list.querySelectorAll<HTMLElement>(`:scope > ${PULL_REQUEST_ROW_SELECTOR}`)) {
      setFlagAttribute(row, HIDDEN_DRAFT_ATTRIBUTE, isHidden && isDraftRow(row));
    }
    showGroupsWithOnlyDrafts(list, isHidden);
  }
  for (const card of document.querySelectorAll(CARD_SELECTOR)) {
    showBanner(card, onShowDrafts);
  }
}

export { showDraftsHidden };
