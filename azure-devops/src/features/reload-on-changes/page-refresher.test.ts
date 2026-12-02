import {
  FAILED_PAGE_CHECK_RETRY_MS,
  MAX_WAIT_FOR_READY_MS,
  PAGE_CHECK_INTERVAL_MS,
  createPageRefresher,
} from "./page-refresher.ts";
import type { PageRefresher, WatchedPage } from "./page-refresher.ts";
import { AdoRequestError } from "../../core/ado-client.ts";
import assert from "node:assert/strict";
import { test } from "node:test";

interface FakeBrowser {
  clock: number;
  failWith: Error | null;
  fetchedKeys: string[];
  isOwnerBusy: boolean;
  isPageReady: boolean;
  isTabActive: boolean;
  pageKey: string | null;
  refreshCount: number;
  retryAfterSeconds: number | null;
  serverContent: string;
}

function refresherOnFakeBrowser(): { browser: FakeBrowser; refresher: PageRefresher } {
  const browser: FakeBrowser = {
    clock: 0,
    failWith: null,
    fetchedKeys: [],
    isOwnerBusy: false,
    isPageReady: true,
    isTabActive: true,
    pageKey: "page-a",
    refreshCount: 0,
    retryAfterSeconds: null,
    serverContent: "original",
  };
  const pageWithKey = (key: string): WatchedPage<string> => ({
    async fetchSnapshot() {
      browser.fetchedKeys.push(key);
      if (browser.failWith) {
        throw browser.failWith;
      }
      return { retryAfterSeconds: browser.retryAfterSeconds, snapshot: browser.serverContent };
    },
    hasChanged: (loaded, current) => loaded !== current,
    isReady: () => browser.isPageReady,
    key,
  });
  const refresher = createPageRefresher({
    currentPage: () => (browser.pageKey === null ? null : pageWithKey(browser.pageKey)),
    isTabActive: () => browser.isTabActive,
    now: () => browser.clock,
    refresh: () => {
      if (browser.isOwnerBusy) {
        return false;
      }
      browser.refreshCount += 1;
      return true;
    },
  });
  return { browser, refresher };
}

test("the first check records the page and does not refresh", async () => {
  const { browser, refresher } = refresherOnFakeBrowser();
  await refresher.check();
  assert.deepEqual(browser.fetchedKeys, ["page-a"]);
  assert.equal(browser.refreshCount, 0);
});

test("refreshes when the page changed at the next check", async () => {
  const { browser, refresher } = refresherOnFakeBrowser();
  await refresher.check();
  browser.serverContent = "changed";

  browser.clock = PAGE_CHECK_INTERVAL_MS - 1;
  await refresher.check();
  assert.equal(browser.fetchedKeys.length, 1, "waits for the interval");

  browser.clock = PAGE_CHECK_INTERVAL_MS;
  await refresher.check();
  assert.equal(browser.refreshCount, 1);
});

test("does not refresh when nothing changed", async () => {
  const { browser, refresher } = refresherOnFakeBrowser();
  await refresher.check();
  browser.clock = PAGE_CHECK_INTERVAL_MS;
  await refresher.check();
  assert.equal(browser.fetchedKeys.length, 2);
  assert.equal(browser.refreshCount, 0);
});

test("does not check while the tab is inactive", async () => {
  const { browser, refresher } = refresherOnFakeBrowser();
  await refresher.check();
  browser.serverContent = "changed";
  browser.isTabActive = false;
  browser.clock = 10 * PAGE_CHECK_INTERVAL_MS;
  await refresher.check();
  await refresher.check({ immediately: true });
  assert.equal(browser.fetchedKeys.length, 1);
  assert.equal(browser.refreshCount, 0);
});

test("checks right away when the tab becomes active", async () => {
  const { browser, refresher } = refresherOnFakeBrowser();
  await refresher.check();
  browser.serverContent = "changed";
  browser.clock = 1;
  await refresher.check({ immediately: true });
  assert.equal(browser.refreshCount, 1);
});

test("records a page that loaded in an inactive tab", async () => {
  const { browser, refresher } = refresherOnFakeBrowser();
  browser.isTabActive = false;
  await refresher.check();
  assert.equal(browser.fetchedKeys.length, 1);

  browser.serverContent = "changed";
  browser.isTabActive = true;
  await refresher.check({ immediately: true });
  assert.equal(browser.refreshCount, 1);
});

test("does nothing on pages that are not watched", async () => {
  const { browser, refresher } = refresherOnFakeBrowser();
  browser.pageKey = null;
  await refresher.check({ immediately: true });
  assert.equal(browser.fetchedKeys.length, 0);
});

test("each page has its own record", async () => {
  const { browser, refresher } = refresherOnFakeBrowser();
  await refresher.check();
  browser.pageKey = "page-b";
  browser.serverContent = "content of b";
  await refresher.check({ immediately: true });
  assert.deepEqual(browser.fetchedKeys, ["page-a", "page-b"]);
  assert.equal(browser.refreshCount, 0, "another page is not a change");
});

test("a page left and revisited is compared with what it showed last", async () => {
  const { browser, refresher } = refresherOnFakeBrowser();
  await refresher.check();
  browser.pageKey = null;
  await refresher.check();
  browser.serverContent = "changed";
  browser.pageKey = "page-a";
  await refresher.check({ immediately: true });
  assert.equal(browser.refreshCount, 1);
});

test("a failed check is retried later and does not refresh", async () => {
  const { browser, refresher } = refresherOnFakeBrowser();
  await refresher.check();
  browser.failWith = new AdoRequestError(500, null);
  browser.clock = PAGE_CHECK_INTERVAL_MS;
  await refresher.check();
  assert.equal(browser.refreshCount, 0);

  browser.failWith = null;
  browser.serverContent = "changed";
  browser.clock += FAILED_PAGE_CHECK_RETRY_MS - 1;
  await refresher.check();
  assert.equal(browser.fetchedKeys.length, 2);
  browser.clock += 1;
  await refresher.check();
  assert.equal(browser.refreshCount, 1);
});

test("Retry-After pauses checks, also immediate ones", async () => {
  const { browser, refresher } = refresherOnFakeBrowser();
  browser.retryAfterSeconds = 120;
  await refresher.check();
  browser.clock = 119_999;
  await refresher.check({ immediately: true });
  assert.equal(browser.fetchedKeys.length, 1);
  browser.clock = 120_000;
  await refresher.check({ immediately: true });
  assert.equal(browser.fetchedKeys.length, 2);
});

test("overlapping checks send one request", async () => {
  const { browser, refresher } = refresherOnFakeBrowser();
  await Promise.all([refresher.check(), refresher.check({ immediately: true })]);
  assert.equal(browser.fetchedKeys.length, 1);
});

test("after a refresh, the page is compared with what the refresh showed", async () => {
  const { browser, refresher } = refresherOnFakeBrowser();
  await refresher.check();
  browser.serverContent = "changed";
  browser.clock = PAGE_CHECK_INTERVAL_MS;
  await refresher.check();
  browser.clock += PAGE_CHECK_INTERVAL_MS;
  await refresher.check();
  assert.equal(browser.refreshCount, 1);
});

test("a refresh that waits for the owner comes at the next check", async () => {
  const { browser, refresher } = refresherOnFakeBrowser();
  await refresher.check();
  browser.serverContent = "changed";
  browser.isOwnerBusy = true;
  browser.clock = PAGE_CHECK_INTERVAL_MS;
  await refresher.check();
  assert.equal(browser.refreshCount, 0);

  browser.isOwnerBusy = false;
  browser.clock += PAGE_CHECK_INTERVAL_MS;
  await refresher.check();
  assert.equal(browser.refreshCount, 1);
});

test("arriving at a page again checks it right away", async () => {
  const { browser, refresher } = refresherOnFakeBrowser();
  await refresher.check();
  browser.pageKey = null;
  await refresher.check();
  browser.serverContent = "changed";
  browser.pageKey = "page-a";
  browser.clock = 1;
  await refresher.check();
  assert.equal(browser.refreshCount, 1);
});

test("an arrival check waits until the page shows its rows", async () => {
  const { browser, refresher } = refresherOnFakeBrowser();
  await refresher.check();
  browser.pageKey = "page-b";
  browser.isPageReady = false;
  await refresher.check();
  assert.deepEqual(browser.fetchedKeys, ["page-a"]);

  browser.isPageReady = true;
  await refresher.check();
  assert.deepEqual(browser.fetchedKeys, ["page-a", "page-b"]);
});

test("after the arrival check, staying on the page waits for the interval", async () => {
  const { browser, refresher } = refresherOnFakeBrowser();
  await refresher.check();
  browser.clock = 1;
  await refresher.check();
  assert.equal(browser.fetchedKeys.length, 1);
});

test("a page that shows no rows is checked once the wait for them runs out", async () => {
  const { browser, refresher } = refresherOnFakeBrowser();
  browser.isPageReady = false;
  await refresher.check();
  browser.clock = MAX_WAIT_FOR_READY_MS - 1;
  await refresher.check();
  assert.deepEqual(browser.fetchedKeys, []);

  browser.clock = MAX_WAIT_FOR_READY_MS;
  await refresher.check();
  assert.deepEqual(browser.fetchedKeys, ["page-a"]);
});
