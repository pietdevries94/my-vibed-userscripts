const MIN_TIME_BETWEEN_RELOADS_MS = 15_000;
const LAST_RELOAD_STORAGE_KEY = "fix-ado-last-page-reload";

/** Inputs the owner types in. A checkbox, a radio or an input button holds nothing typed. */
const TEXT_FIELD_SELECTOR =
  "textarea, input:not([type=checkbox], [type=radio], [type=button], [type=submit], [type=reset])";

function isOwnerBusy(document: Document): boolean {
  const focused = document.activeElement;
  const isTyping =
    focused !== null &&
    (focused.matches(TEXT_FIELD_SELECTOR) ||
      ("isContentEditable" in focused && focused.isContentEditable === true));
  const hasOpenDialog = document.querySelector('[role="dialog"], dialog[open]') !== null;
  return isTyping || hasOpenDialog;
}

/** Records this reload or refresh, unless the last one was too recent. False when it must wait. */
function claimPageUpdate(sessionStorage: Storage): boolean {
  try {
    const lastReloadAt = Number(sessionStorage.getItem(LAST_RELOAD_STORAGE_KEY));
    if (Date.now() - lastReloadAt < MIN_TIME_BETWEEN_RELOADS_MS) {
      return false;
    }
    sessionStorage.setItem(LAST_RELOAD_STORAGE_KEY, String(Date.now()));
    return true;
  } catch {
    return false;
  }
}

/**
 * Reloads the page, unless the owner types or has a dialog open (a work item, for example),
 * or the page reloaded moments ago, so a bug cannot cause a reload loop. The next check retries.
 */
function reloadWhenIdle(window: Window & typeof globalThis): void {
  if (!isOwnerBusy(window.document) && claimPageUpdate(window.sessionStorage)) {
    window.location.reload();
  }
}

/** How a refresh had Azure DevOps load the page again. */
type RefreshMethod = "side-panel-link" | "selected-tab" | "page-reload";

/** Side panel hub links, then the page's selected tab: Azure DevOps's own links to a page. */
const OWN_LINK_SELECTORS: [RefreshMethod, string][] = [
  ["side-panel-link", "a.navigation-link[href]"],
  ["selected-tab", "a.bolt-tab.selected[href]"],
];

/** Azure DevOps's own link to the page the window shows, and which kind it is, or null. */
function findOwnLink(window: Window): { link: HTMLElement; method: RefreshMethod } | null {
  const { pathname } = window.location;
  for (const [method, selector] of OWN_LINK_SELECTORS) {
    const link = [...window.document.querySelectorAll<HTMLAnchorElement>(selector)].find(
      (anchor) => new URL(anchor.href, window.location.href).pathname === pathname,
    );
    if (link !== undefined) {
      return { link, method };
    }
  }
  return null;
}

/**
 * Has Azure DevOps load the page again, as when the owner clicks its link to the page: its own
 * navigation fetches the page's data, without a page reload. Without such a link it reloads.
 * Waits as `reloadWhenIdle` does. The method it used, or null when it waits.
 */
function refreshWhenIdle(window: Window & typeof globalThis): RefreshMethod | null {
  if (isOwnerBusy(window.document) || !claimPageUpdate(window.sessionStorage)) {
    return null;
  }
  const ownLink = findOwnLink(window);
  if (ownLink === null) {
    window.location.reload();
    return "page-reload";
  }
  ownLink.link.click();
  return ownLink.method;
}

export type { RefreshMethod };
export { isOwnerBusy, refreshWhenIdle, reloadWhenIdle };
