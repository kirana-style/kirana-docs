import { css } from "@kirana-style/core"

import { breakpoint, space } from "@/lib/kirana/scales"

import { CHROME } from "./chrome"

export const page = {
  // The article, and from `xl` up a rail beside it for the table of contents.
  grid: css({
    display: "grid",
    gap: space[12],
    paddingInline: { base: space[5], [breakpoint.md]: space[12] },
    // The first line of each column, the breadcrumb and the rail's name, sits the same
    // distance under the bar.
    paddingBlockStart: space[6],
    paddingBlockEnd: space[16],
    gridTemplateColumns: {
      base: "minmax(0, 1fr)",
      [breakpoint.xl]: "minmax(0, 1fr) 15rem",
    },
  }),
  // A width to read at, unless the reader chose the whole column (`data-wide`).
  article: css({
    minWidth: 0,
    width: "100%",
    maxWidth: { base: "46rem", "[data-wide]": "none" },
    marginInline: "auto",
  }),
  // Where the page is, and what a reader can do with it.
  top: css({
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space[3],
    marginBlockEnd: space[8],
  }),
  lead: css({ display: "flex", alignItems: "center", gap: space[3] }),
  tools: css({ display: "flex", alignItems: "center", gap: space[2] }),
  // What follows the article; no space for it on a page with nothing there.
  foot: css({
    display: "grid",
    gap: space[6],
    marginBlockStart: { base: space[14], ":empty": "0" },
  }),
  // Under the bar as the page scrolls, with a scroll of its own for a long list of headings.
  rail: css({
    display: { base: "none", [breakpoint.xl]: "block" },
    position: "sticky",
    insetBlockStart: `calc(${CHROME} + ${space[4]})`,
    alignSelf: "start",
    // Its name on the breadcrumb's line, which the page's tools make taller.
    paddingBlockStart: space[2],
    maxHeight: `calc(100dvh - ${CHROME} - ${space[12]})`,
    overflowY: "auto",
    scrollbarWidth: "thin",
  }),
  railFooter: css({ marginBlockStart: space[8] }),
}
