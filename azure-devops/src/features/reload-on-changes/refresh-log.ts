// Log entries for the dev file's capture: what each refresh check found, and which of Azure
// DevOps's own requests followed a refresh. The release build drops the log() calls.
import { log } from "../../../../shared/runtime/script-log.ts";

/** Requests the script never sends, so Azure DevOps sent them, and the shape of a threads one. */
const OWN_REQUEST = /HierarchyQuery|\/threads\?/u;
const MAX_LOGGED_REQUESTS = 30;

/** Logs the page's requests that follow a refresh, by kind and time since it, up to a cap. */
function logRequestsAfterRefresh(refreshedAt: number): void {
  let logged = 0;
  const observer = new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      const kind = OWN_REQUEST.exec(entry.name)?.[0];
      if (kind !== undefined && logged < MAX_LOGGED_REQUESTS) {
        logged += 1;
        log("request after refresh", { kind, msAfter: Math.round(entry.startTime - refreshedAt) });
      }
    }
    if (logged >= MAX_LOGGED_REQUESTS) {
      observer.disconnect();
    }
  });
  observer.observe({ type: "resource" });
}

export { logRequestsAfterRefresh };
