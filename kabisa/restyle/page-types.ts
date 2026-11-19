// The page types the restyle checks: each with its artboard, a Dutch capture and a fake-site path
// of that type. Dev file only.

interface RestylePageType {
  page: string;
  artboard: string;
  capture: string;
  path: string;
}

/** The page types with their artboard, Dutch capture and a fake-site path of that type. */
const PAGE_TYPES: RestylePageType[] = [
  { artboard: "Main", capture: "home", page: "home", path: "/" },
  {
    artboard: "BlogDetail",
    capture: "blog-detail-481qw6",
    page: "blog-detail",
    path: "/blog/text-1/",
  },
  { artboard: "BlogList", capture: "blog-list-nsze2m", page: "blog-list", path: "/blog/" },
  {
    artboard: "CasesDetail",
    capture: "cases-detail-99mzng",
    page: "cases-detail",
    path: "/cases/text-1/",
  },
  { artboard: "CasesList", capture: "cases-list-ryf0i7", page: "cases-list", path: "/cases/" },
  {
    artboard: "InsightsDetail",
    capture: "insights-detail-9c91i5",
    page: "insights-detail",
    path: "/insights/text-1/",
  },
  {
    artboard: "InsightsList",
    capture: "insights-list-k785ls",
    page: "insights-list",
    path: "/insights/",
  },
  {
    artboard: "JobsDetail",
    capture: "jobs-detail-f3t3cw",
    page: "jobs-detail",
    path: "/jobs/text-1/",
  },
  { artboard: "JobsList", capture: "jobs-list-nxfefe", page: "jobs-list", path: "/jobs/" },
  {
    artboard: "NieuwsDetail",
    capture: "nieuws-detail-df55zm",
    page: "nieuws-detail",
    path: "/nieuws/text-1/",
  },
  { artboard: "NieuwsList", capture: "nieuws-list-1q3yrm", page: "nieuws-list", path: "/nieuws/" },
  { artboard: "PageDetail", capture: "page-detail-226h97", page: "page-detail", path: "/text-1/" },
  {
    artboard: "SectorenDetail",
    capture: "sectoren-detail-s69k5y",
    page: "sectoren-detail",
    path: "/sectoren/text-1/",
  },
  {
    artboard: "SectorenList",
    capture: "sectoren-list-dpg306",
    page: "sectoren-list",
    path: "/sectoren/",
  },
  {
    artboard: "ServicesDetail",
    capture: "services-detail-daui5x",
    page: "services-detail",
    path: "/services/text-1/",
  },
  {
    artboard: "ServicesList",
    capture: "services-list-lml2z1",
    page: "services-list",
    path: "/services/",
  },
  {
    artboard: "TechniquesToolsDetail",
    capture: "techniques-tools-detail-ivfpaa",
    page: "techniques-tools-detail",
    path: "/techniques-tools/text-1/",
  },
  {
    artboard: "TechniquesToolsList",
    capture: "techniques-tools-list-j0kdqo",
    page: "techniques-tools-list",
    path: "/techniques-tools/",
  },
];

export type { RestylePageType };
export { PAGE_TYPES };
