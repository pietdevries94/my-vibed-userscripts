import { JSDOM } from "jsdom";
import assert from "node:assert/strict";
import { showDraftsHidden } from "./hidden-drafts.ts";
import { test } from "node:test";

type Child = (document: Document) => Element;

const ignoreClick = (): void => undefined;

/** A pull request row. The HTML parser would move an `<a>` out of a `<tbody>`, so it is built. */
const row =
  (id: number, isDraft: boolean): Child =>
  (document) => {
    const link = document.createElement("a");
    link.className = "bolt-table-row";
    link.href = `/fake-org/p/_git/r/pullrequest/${id}`;
    if (isDraft) {
      link.append(
        Object.assign(document.createElement("span"), { className: "repos-pr-list-draft-pill" }),
      );
    }
    return link;
  };

const groupRow =
  (key: string): Child =>
  (document) => {
    const group = document.createElement("tr");
    group.className = "fix-ado-work-item-group";
    group.dataset.fixAdoWorkItemGroup = key;
    return group;
  };

function listOf(...children: Child[]): Document {
  const { document } = new JSDOM(
    '<!doctype html><table class="repos-pr-list"><tbody></tbody></table>',
  ).window;
  document.querySelector("tbody")?.append(...children.map((child) => child(document)));
  return document;
}

const hiddenRowIds = (document: Document): string[] =>
  [...document.querySelectorAll("a[data-fix-ado-hidden-draft]")].map(
    (element) => element.getAttribute("href")?.split("/").at(-1) ?? "",
  );

const hiddenGroupKeys = (document: Document): string[] =>
  [
    ...document.querySelectorAll<HTMLElement>(".fix-ado-work-item-group[data-fix-ado-only-drafts]"),
  ].map((element) => element.dataset.fixAdoWorkItemGroup ?? "");

test("hides the draft rows and keeps the others", () => {
  const document = listOf(row(1, true), row(2, false), row(3, true));
  showDraftsHidden(document, true, ignoreClick);
  assert.deepEqual(hiddenRowIds(document), ["1", "3"]);
});

test("shows the draft rows again when the switch is off", () => {
  const document = listOf(row(1, true), row(2, false));
  showDraftsHidden(document, true, ignoreClick);
  showDraftsHidden(document, false, ignoreClick);
  assert.deepEqual(hiddenRowIds(document), []);
});

test("shows a row again once it is no longer a draft", () => {
  const document = listOf(row(1, true));
  showDraftsHidden(document, true, ignoreClick);
  document.querySelector(".repos-pr-list-draft-pill")?.remove();
  showDraftsHidden(document, true, ignoreClick);
  assert.deepEqual(hiddenRowIds(document), []);
});

test("hides a work item group whose pull requests are all drafts", () => {
  const document = listOf(
    groupRow("a"),
    row(1, true),
    row(2, true),
    groupRow("b"),
    row(3, true),
    row(4, false),
  );
  showDraftsHidden(document, true, ignoreClick);
  assert.deepEqual(hiddenGroupKeys(document), ["a"]);
  showDraftsHidden(document, false, ignoreClick);
  assert.deepEqual(hiddenGroupKeys(document), []);
});

/** A section card around a list, as Azure DevOps draws it. */
const CARD = `<div class="repos-pr-section-card"><div class="bolt-card-content"><div class="flex-column">
  <div class="bolt-table-container"><table class="repos-pr-list"><tbody></tbody></table></div>
</div></div></div>`;

function cardsOf(...lists: Child[][]): Document {
  const { document } = new JSDOM(`<!doctype html><body>${lists.map(() => CARD).join("")}</body>`)
    .window;
  const bodies = document.querySelectorAll("tbody");
  for (const [index, children] of lists.entries()) {
    bodies[index]?.append(...children.map((child) => child(document)));
  }
  return document;
}

const bannerTexts = (document: Document): (string | null)[] =>
  [...document.querySelectorAll(".repos-pr-section-card")].map(
    (card) => card.querySelector(".fix-ado-hidden-drafts-count")?.textContent ?? null,
  );

test("each card that hides drafts says how many, above its list", () => {
  const document = cardsOf(
    [row(1, true), row(2, true), row(3, false)],
    [row(4, false)],
    [row(5, true)],
  );
  showDraftsHidden(document, true, ignoreClick);
  assert.deepEqual(bannerTexts(document), ["2 drafts hidden", null, "1 draft hidden"]);
  const banner = document.querySelector(".fix-ado-hidden-drafts-banner");
  assert.equal(banner?.nextElementSibling?.className, "bolt-table-container");
});

test("the banners go once the switch is off", () => {
  const document = cardsOf([row(1, true)]);
  showDraftsHidden(document, true, ignoreClick);
  showDraftsHidden(document, false, ignoreClick);
  assert.deepEqual(bannerTexts(document), [null]);
});

const ignoreChanges = (): void => undefined;

test("a sync that changes nothing leaves the page alone", () => {
  const { window } = new JSDOM(`<!doctype html><body>${CARD}</body>`);
  window.document.querySelector("tbody")?.append(row(1, true)(window.document));
  showDraftsHidden(window.document, true, ignoreClick);
  const observer = new window.MutationObserver(ignoreChanges);
  observer.observe(window.document.body, { attributes: true, childList: true, subtree: true });
  showDraftsHidden(window.document, true, ignoreClick);
  assert.deepEqual(observer.takeRecords(), []);
});

test("the banner's Show drafts button calls back", () => {
  const document = cardsOf([row(1, true)]);
  let clicks = 0;
  showDraftsHidden(document, true, () => {
    clicks += 1;
  });
  const button = document.querySelector<HTMLButtonElement>(".fix-ado-hidden-drafts-banner button");
  assert.equal(button?.textContent, "Show drafts");
  assert.equal(button?.type, "button");
  button?.click();
  assert.equal(clicks, 1);
});
