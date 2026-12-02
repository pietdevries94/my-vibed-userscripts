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

/**
 * Has Azure DevOps show the page again with fresh data, without a reload, so nothing flashes:
 * its router handles a popstate event as a navigation to the address bar. Waits as
 * `reloadWhenIdle` does. False when it waits.
 */
function refreshWhenIdle(window: Window & typeof globalThis): boolean {
  if (isOwnerBusy(window.document) || !claimPageUpdate(window.sessionStorage)) {
    return false;
  }
  const state: unknown = window.history.state;
  window.dispatchEvent(new window.PopStateEvent("popstate", { state }));
  return true;
}

export { isOwnerBusy, refreshWhenIdle, reloadWhenIdle };
