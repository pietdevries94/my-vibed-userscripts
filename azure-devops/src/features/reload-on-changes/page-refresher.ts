import { AdoRequestError } from "../../core/ado-client.ts";
import { log } from "../../../../shared/runtime/script-log.ts";

const PAGE_CHECK_INTERVAL_MS = 30_000;
const FAILED_PAGE_CHECK_RETRY_MS = 60_000;
const MS_PER_SECOND = 1000;

/** A page whose content on the server can be compared with what the browser loaded. */
interface WatchedPage<Snapshot> {
  /** Identifies the page, so each page is compared with its own first load. */
  key: string;
  fetchSnapshot: () => Promise<{ snapshot: Snapshot; retryAfterSeconds: number | null }>;
  // oxlint-disable-next-line typescript/method-signature-style -- method syntax keeps WatchedPage<Snapshot> assignable to WatchedPage<unknown>
  hasChanged(shown: Snapshot, current: Snapshot): boolean;
}

interface RefresherOptions {
  now: () => number;
  /** The watched page the browser shows, or null on any other page. */
  currentPage: () => WatchedPage<unknown> | null;
  isTabActive: () => boolean;
  /** Shows the page's new content. False when the refresh has to wait, such as while the owner types. */
  refresh: () => boolean;
}

interface PageRefresher {
  /** `immediately` skips the wait between checks. Use it when the tab becomes active. */
  check: (when?: { immediately?: boolean }) => Promise<void>;
}

interface RefresherState {
  options: RefresherOptions;
  /**
   * What each page showed at its first load or last refresh. Kept when the owner leaves a page:
   * ADO can show cached content after in-app navigation.
   */
  shownSnapshots: Map<string, unknown>;
  nextCheckAt: number;
  pausedUntil: number;
  isChecking: boolean;
}

interface CheckedPage {
  page: WatchedPage<unknown>;
  hasShownSnapshot: boolean;
}

/** The first check of a page always runs. Later ones wait for an active tab and the interval. */
function isCheckDue(
  state: RefresherState,
  page: WatchedPage<unknown>,
  immediately: boolean,
): boolean {
  if (!state.shownSnapshots.has(page.key)) {
    return true;
  }
  if (!state.options.isTabActive() || state.options.now() < state.pausedUntil) {
    return false;
  }
  return immediately || state.options.now() >= state.nextCheckAt;
}

function pauseFor(state: RefresherState, retryAfterSeconds: number | null): void {
  if (retryAfterSeconds !== null) {
    state.pausedUntil = state.options.now() + retryAfterSeconds * MS_PER_SECOND;
  }
}

function compareWithShown(
  state: RefresherState,
  { page, hasShownSnapshot }: CheckedPage,
  snapshot: unknown,
): void {
  const hasChanged =
    hasShownSnapshot && page.hasChanged(state.shownSnapshots.get(page.key), snapshot);
  const isRefreshed = hasChanged && state.options.refresh();
  // The kind of page only, such as "pull-request-inbox": a list's key names its repository.
  const [pageKind] = page.key.split(":");
  log("refresh check", { hasChanged, isFirst: !hasShownSnapshot, isRefreshed, pageKind });
  if (!hasChanged || isRefreshed) {
    state.shownSnapshots.set(page.key, snapshot);
  }
}

function recordFailure(state: RefresherState, error: unknown): void {
  if (error instanceof AdoRequestError) {
    pauseFor(state, error.retryAfterSeconds);
  }
  state.nextCheckAt = state.options.now() + FAILED_PAGE_CHECK_RETRY_MS;
}

async function runCheck(state: RefresherState, page: WatchedPage<unknown>): Promise<void> {
  const checkedPage = { hasShownSnapshot: state.shownSnapshots.has(page.key), page };
  state.isChecking = true;
  try {
    const { snapshot, retryAfterSeconds } = await page.fetchSnapshot();
    pauseFor(state, retryAfterSeconds);
    state.nextCheckAt = state.options.now() + PAGE_CHECK_INTERVAL_MS;
    compareWithShown(state, checkedPage, snapshot);
  } catch (error) {
    recordFailure(state, error);
  } finally {
    state.isChecking = false;
  }
}

/**
 * Refreshes the page when its content on the server differs from what the page
 * shows. Checks only while the tab is active, except for the first check of a
 * page, which records what the page loaded.
 */
function createPageRefresher(options: RefresherOptions): PageRefresher {
  const state: RefresherState = {
    isChecking: false,
    nextCheckAt: 0,
    options,
    pausedUntil: 0,
    shownSnapshots: new Map(),
  };
  return {
    async check({ immediately = false } = {}) {
      const page = options.currentPage();
      if (!page || state.isChecking || !isCheckDue(state, page, immediately)) {
        return;
      }
      await runCheck(state, page);
    },
  };
}

export type { PageRefresher, WatchedPage };
export { FAILED_PAGE_CHECK_RETRY_MS, PAGE_CHECK_INTERVAL_MS, createPageRefresher };
