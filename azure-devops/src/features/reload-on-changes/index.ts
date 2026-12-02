import type { Feature } from "../../core/feature.ts";
import type { Page } from "../../core/page.ts";
import type { WatchedPage } from "./page-refresher.ts";
import { createPageRefresher } from "./page-refresher.ts";
import { findPullRequestRows } from "../../pull-requests/pr-list.ts";
import { logRequestsAfterRefresh } from "./refresh-log.ts";
import { watchPullRequestInbox } from "./pr-inbox-watch.ts";
import { watchPullRequestList } from "./pr-list-watch.ts";

const reloadOnChanges: Feature = {
  change: { kind: "updated", version: "1.34.0" },
  description:
    "The pull request inbox and lists load again when something changes on the server, comments included, through Azure DevOps's own link to the page. Waits while you type.",
  // The id predates the in-place refresh. It stays: it keeps the owner's on/off choice.
  id: "reload-on-changes",
  name: "Refresh pull request lists when they change",
  start({ basePath, client, document, now, refreshWhenIdle }) {
    let shownPage: Page = { kind: "other" };
    const onScreenPullRequestIds = (): number[] =>
      findPullRequestRows(document, basePath).map(({ pullRequest }) => pullRequest.pullRequestId);
    function watchedPage(): WatchedPage<unknown> | null {
      if (shownPage.kind === "pull-request-list") {
        return watchPullRequestList(client, shownPage.listPage, onScreenPullRequestIds);
      }
      if (shownPage.kind === "pull-request-inbox") {
        return watchPullRequestInbox(client, onScreenPullRequestIds);
      }
      return null;
    }
    let isTabActive = false;
    const refresher = createPageRefresher({
      currentPage: watchedPage,
      isTabActive: () => isTabActive,
      now,
      refresh() {
        const method = refreshWhenIdle();
        if (method !== null) {
          logRequestsAfterRefresh(method, performance.now());
        }
        return method !== null;
      },
    });
    return {
      sync(tick) {
        shownPage = tick.page;
        ({ isTabActive } = tick);
        void refresher.check({ immediately: tick.reason === "tab-shown" });
      },
    };
  },
  styles: [],
};

export { reloadOnChanges };
