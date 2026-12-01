import { JSDOM } from "jsdom";
import assert from "node:assert/strict";
import { showDraftsHidden } from "./hidden-drafts.ts";
import { test } from "node:test";

type Child = (document: Document) => Element;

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
  assert.equal(showDraftsHidden(document, true), 2);
  assert.deepEqual(hiddenRowIds(document), ["1", "3"]);
});

test("shows the draft rows again when the switch is off", () => {
  const document = listOf(row(1, true), row(2, false));
  showDraftsHidden(document, true);
  assert.equal(showDraftsHidden(document, false), 0);
  assert.deepEqual(hiddenRowIds(document), []);
});

test("shows a row again once it is no longer a draft", () => {
  const document = listOf(row(1, true));
  showDraftsHidden(document, true);
  document.querySelector(".repos-pr-list-draft-pill")?.remove();
  showDraftsHidden(document, true);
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
  showDraftsHidden(document, true);
  assert.deepEqual(hiddenGroupKeys(document), ["a"]);
  showDraftsHidden(document, false);
  assert.deepEqual(hiddenGroupKeys(document), []);
});
