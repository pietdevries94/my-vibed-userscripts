// A switch on the pull request lists, such as "Group by work item": in a repository list's
// tab bar, or in a bar of its own above the inbox's lists. switch.css styles it.
import { createSwitch, showSwitchOn } from "./switch.ts";

const BAR_CLASS = "fix-ado-list-switch-bar";
const CHIP_CLASS = "fix-ado-list-switch-chip";
const TABBAR_SELECTOR = ".bolt-tabbar:has(> .bolt-tabbar-tabs)";
const PAGE_CONTENT_SELECTOR = ".page-content";

/** Which switch: its own class, so each feature finds its switch again, and its label. */
interface ListSwitch {
  className: string;
  label: string;
  /** Its place among the switches, from left to right: a lower rank sits further left. */
  rank: number;
}

interface ListSwitchState {
  isOn: boolean;
  onToggle: () => void;
  /** A short text after the label, such as "3 hidden". Missing or null shows none. */
  chip?: string | null;
}

/** The latest onToggle per switch, so a click always calls the one from the last sync. */
const onToggleBySwitch = new WeakMap<HTMLButtonElement, () => void>();

const rankOf = (toggle: HTMLElement): number => Number(toggle.dataset.fixAdoListSwitchRank);

function createListSwitch(
  document: Document,
  { className, label, rank }: ListSwitch,
): HTMLButtonElement {
  const toggle = createSwitch(document, label);
  toggle.classList.add(className);
  toggle.dataset.fixAdoListSwitchRank = String(rank);
  toggle.addEventListener("click", () => {
    onToggleBySwitch.get(toggle)?.();
  });
  return toggle;
}

/**
 * Puts the switch in the container, before the first switch with a higher rank, else before
 * `end`. A switch already in the container stays, so a sync moves nothing.
 */
function placeByRank(container: Element, toggle: HTMLButtonElement, end: Element | null): void {
  if (toggle.parentElement === container) {
    return;
  }
  const higher = [
    ...container.querySelectorAll<HTMLElement>(":scope > [data-fix-ado-list-switch-rank]"),
  ].find((shown) => rankOf(shown) > rankOf(toggle));
  const next = higher ?? end;
  if (next === null) {
    container.append(toggle);
  } else {
    next.before(toggle);
  }
}

/** In a repository list's tab bar, before its buttons. False without a tab bar. */
function placeInTabbar(document: Document, toggle: HTMLButtonElement): boolean {
  const tabbar = document.querySelector(TABBAR_SELECTOR);
  if (tabbar === null) {
    return false;
  }
  placeByRank(tabbar, toggle, tabbar.querySelector(":scope > .bolt-header-commandbar"));
  return true;
}

/** The bar above the lists, as the first child of the page content, added when missing. */
function barAboveLists(content: Element): Element {
  const bar =
    content.querySelector(`:scope > .${BAR_CLASS}`) ??
    Object.assign(content.ownerDocument.createElement("div"), { className: BAR_CLASS });
  if (content.firstElementChild !== bar) {
    content.prepend(bar);
  }
  return bar;
}

/** In a bar of its own above the lists, as the inbox has no tab bar. */
function placeAboveLists(document: Document, toggle: HTMLButtonElement): void {
  const content = document.querySelector(PAGE_CONTENT_SELECTOR);
  if (content === null) {
    toggle.remove();
    return;
  }
  placeByRank(barAboveLists(content), toggle, null);
}

/** Shows the chip after the label, or removes it. Only touches the DOM on a change. */
function showChip(toggle: HTMLButtonElement, text: string | null): void {
  const shown = toggle.querySelector(`.${CHIP_CLASS}`);
  if (text === null) {
    shown?.remove();
    return;
  }
  let chip = shown;
  if (chip === null) {
    chip = Object.assign(toggle.ownerDocument.createElement("span"), { className: CHIP_CLASS });
    toggle.append(chip);
  }
  if (chip.textContent !== text) {
    chip.textContent = text;
  }
}

/** Removes the switch, and the bar above the lists once no switch is left in it. */
function removeListSwitch(document: Document, { className }: ListSwitch): void {
  document.querySelector(`.${className}`)?.remove();
  const bar = document.querySelector(`.${BAR_CLASS}`);
  if (bar !== null && bar.childElementCount === 0) {
    bar.remove();
  }
}

/** Shows the switch on the lists, on or off. `null` removes it. Only touches the DOM on a change. */
function showListSwitch(
  document: Document,
  listSwitch: ListSwitch,
  state: ListSwitchState | null,
): void {
  if (state === null) {
    removeListSwitch(document, listSwitch);
    return;
  }
  const toggle =
    document.querySelector<HTMLButtonElement>(`.${listSwitch.className}`) ??
    createListSwitch(document, listSwitch);
  if (!placeInTabbar(document, toggle)) {
    placeAboveLists(document, toggle);
  }
  onToggleBySwitch.set(toggle, state.onToggle);
  showSwitchOn(toggle, state.isOn);
  showChip(toggle, state.chip ?? null);
}

export type { ListSwitch, ListSwitchState };
export { showListSwitch };
