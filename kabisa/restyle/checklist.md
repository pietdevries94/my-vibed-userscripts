# Windows 98 mode: checklist

One row per state. A row is done with a capture, an artboard, CSS and a `restyle:diff` result. The
artboards were drawn from the shared Windows 98 components at the positions of the first CSS
render, on the canvas Kabisa 98; Claude updates them with each design change.
Diff results in brackets come from a scratch run with the same masks and pixel rule, not from
`npm run restyle:diff`.

| State                   | Capture                        | Artboard              | CSS | Diff    |
| ----------------------- | ------------------------------ | --------------------- | --- | ------- |
| home                    | home                           | Main                  | yes | (0.01%) |
| home-end                | home                           | MainBottom            | yes | (~0%)   |
| menu-open               | home                           | MenuOpen              | yes | (0.01%) |
| button-pressed          | home                           | ButtonPressed         | yes | (0.07%) |
| cases-filter-chosen     | cases-list-ryf0i7              | CasesFilter           | yes | (0.00%) |
| blog-detail             | blog-detail-481qw6             | BlogDetail            | yes | (0.00%) |
| blog-list               | blog-list-nsze2m               | BlogList              | yes | (0.01%) |
| cases-detail            | cases-detail-99mzng            | CasesDetail           | yes | (0.00%) |
| cases-list              | cases-list-ryf0i7              | CasesList             | yes | (0.00%) |
| insights-detail         | insights-detail-9c91i5         | InsightsDetail        | yes | (0.00%) |
| insights-list           | insights-list-k785ls           | InsightsList          | yes | (0.01%) |
| jobs-detail             | jobs-detail-f3t3cw             | JobsDetail            | yes | (0.00%) |
| jobs-list               | jobs-list-nxfefe               | JobsList              | yes | (0.00%) |
| nieuws-detail           | nieuws-detail-df55zm           | NieuwsDetail          | yes | (0.00%) |
| nieuws-list             | nieuws-list-1q3yrm             | NieuwsList            | yes | (0.03%) |
| page-detail             | page-detail-226h97             | PageDetail            | yes | (0.03%) |
| sectoren-detail         | sectoren-detail-s69k5y         | SectorenDetail        | yes | (0.00%) |
| sectoren-list           | sectoren-list-dpg306           | SectorenList          | yes | (0.00%) |
| services-detail         | services-detail-daui5x         | ServicesDetail        | yes | (0.14%) |
| services-list           | services-list-lml2z1           | ServicesList          | yes | (0.03%) |
| techniques-tools-detail | techniques-tools-detail-ivfpaa | TechniquesToolsDetail | yes | (0.00%) |
| techniques-tools-list   | techniques-tools-list-j0kdqo   | TechniquesToolsList   | yes | (0.03%) |

## Not yet a state

- A mega menu open: only plain drop-down menus are a state.
- A field focused: Windows 98 shows only the caret, so it looks as unfocused.
- The contact form's errors and its sent message.
- English pages: same page types and CSS; in the audit, not diffed.
- Phone and tablet widths: the bar works (checked at 900 and 400 wide); the slide-out menu is
  drawn by Jet's script, so no capture holds it.

## Checks

- `sections-not-windows`, `headings-without-wordart`, `rounded-corners`: each fails on every page
  type with the mode off, and passes with it on.
- `sideways-scroll`: passes with the mode on and off; it guards against windows that grow too wide.
- `widgets-overlap`: fails on a case page's two lists with the site's negative margin under each
  label, and passes with it reset.

## Bugs the owner found

| Bug                                         | Fix                                                   | Covered by                     |
| ------------------------------------------- | ----------------------------------------------------- | ------------------------------ |
| Text on a photo without a pane              | Backgrounds checked again on `load`: late stylesheets | unit test                      |
| A case's list labels drawn over their links | Widget containers lose the site's block margins       | `widgets-overlap`              |
| A white line between columns                | Column lines and the divider widget are etched lines  | cases-detail, jobs-detail diff |
