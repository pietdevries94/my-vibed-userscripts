// Log entries for the dev file's capture: what each refresh check found, and which of Azure
// DevOps's own requests followed a refresh. The release build drops the log() calls.
import type { RefreshMethod } from "../../core/reload-when-idle.ts";
import { log } from "../../../../shared/runtime/script-log.ts";

/** The page data Azure DevOps loads on its own navigation. The script never requests it. */
const PAGE_DATA_REQUEST = /HierarchyQuery/u;
const THREADS_REQUEST = /\/threads\?/u;
const MAX_LOGGED_REQUESTS = 30;

/**
 * Logs how the refresh went, and the page's requests that follow it, up to a cap. Booleans, as
 * the capture scrubs words it does not know.
 */
function logRequestsAfterRefresh(method: RefreshMethod, refreshedAt: number): void {
  log("refresh sent", {
    isPageReload: method === "page-reload",
    isSelectedTab: method === "selected-tab",
    isSidePanelLink: method === "side-panel-link",
  });
  let logged = 0;
  const observer = new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      const isPageData = PAGE_DATA_REQUEST.test(entry.name);
      const isThreads = THREADS_REQUEST.test(entry.name);
      if ((isPageData || isThreads) && logged < MAX_LOGGED_REQUESTS) {
        logged += 1;
        const msAfter = Math.round(entry.startTime - refreshedAt);
        log("request after refresh", { isPageData, isThreads, msAfter });
      }
    }
    if (logged >= MAX_LOGGED_REQUESTS) {
      observer.disconnect();
    }
  });
  observer.observe({ type: "resource" });
}

export { logRequestsAfterRefresh };
