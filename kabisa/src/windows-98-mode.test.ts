import { startWindows98Mode, topLevelSections } from "./windows-98-mode.ts";
import { JSDOM } from "jsdom";
import assert from "node:assert/strict";
import { test } from "node:test";

const PAGE = `<body>
<header class="elementor-location-header"><section class="elementor-section elementor-top-section">Menu</section></header>
<main>
  <div class="e-con e-parent" id="banner"><div class="e-con e-child"></div></div>
  <div class="e-con e-parent" id="hero"><h1>Invented title</h1><div class="e-con e-child">Inner</div></div>
  <section class="elementor-section elementor-top-section" id="old"><h2>Invented section</h2></section>
</main>
<footer class="elementor-location-footer"><section class="elementor-section elementor-top-section"><h3>Invented links</h3></section></footer>
</body>`;

test("each section outside another section, the header and the footer becomes a window", () => {
  const { document } = new JSDOM(PAGE).window;
  assert.deepEqual(
    topLevelSections(document).map((section) => section.id),
    ["banner", "hero", "old"],
  );
});

const TITLED_PAGE = `<body>
<div class="e-con e-parent"><div class="e-con e-child"></div></div>
<div class="e-con e-parent"><h3>Invented title</h3></div>
</body>`;

test("a window is titled by its section's first heading, or Kabisa without one", () => {
  const { document } = new JSDOM(TITLED_PAGE).window;
  startWindows98Mode(document, { pathname: "/" });
  assert.deepEqual(
    topLevelSections(document).map((section) => section.dataset.kabisa98Title),
    ["Kabisa", "Invented title"],
  );
});
