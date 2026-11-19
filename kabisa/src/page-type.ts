// Which kind of kabisa.nl page a path shows. Windows 98 mode scopes its rules by it, and the
// capture and the fake site name pages by it.

/** The site's sections: each first path segment that groups pages of one type. */
const SECTION_WORDS = [
  "blog",
  "cases",
  "insights",
  "jobs",
  "news",
  "nieuws",
  "sectoren",
  "services",
  "tech",
  "techniques-tools",
];
const SECTIONS = new Set(SECTION_WORDS);

/** The path's segments without the language prefix. */
function contentSegments(pathname: string): string[] {
  const segments = pathname.split("/").filter(Boolean);
  return segments[0] === "en" ? segments.slice(1) : segments;
}

function isEnglish(pathname: string): boolean {
  return pathname.split("/").find(Boolean) === "en";
}

/**
 * "home", a section's "<section>-list" or "<section>-detail", or "page-detail" for a page
 * outside the sections, such as the contact page.
 */
function pageType(pathname: string): string {
  const segments = contentSegments(pathname);
  const [section] = segments;
  if (section === undefined) {
    return "home";
  }
  if (!SECTIONS.has(section)) {
    return "page-detail";
  }
  return segments.length > 1 ? `${section}-detail` : `${section}-list`;
}

export { SECTION_WORDS, isEnglish, pageType };
