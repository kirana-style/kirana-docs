import { css, keyframes } from "@kirana-style/core"

import { duration, space } from "@/lib/kirana/scales"
import { radius, theme } from "@/lib/kirana/tokens"

const REDUCED = "@media (prefers-reduced-motion: reduce)"

const appear = keyframes({ from: { opacity: 0 }, to: { opacity: 1 } })

/** The room round the open picture, where the button that closes it stands. */
const ROOM = "3.75rem"

export const imageZoom = {
  // As wide as its picture, which the button covers.
  root: css({
    position: "relative",
    display: "block",
    width: "fit-content",
    maxWidth: "100%",
  }),
  // As the prose draws a picture.
  image: css({
    maxWidth: "100%",
    height: "auto",
    borderRadius: radius.md,
    boxShadow: `0 0 0 1px ${theme.border}`,
  }),
  zoomable: css({ cursor: "zoom-in" }),
  trigger: css({
    position: "absolute",
    inset: 0,
    borderRadius: radius.md,
    pointerEvents: "none",
    outlineOffset: "2px",
  }),
  dialog: css({
    position: "fixed",
    inset: 0,
    display: "grid",
    placeItems: "center",
    width: "100%",
    maxWidth: "none",
    height: "100dvh",
    maxHeight: "none",
    paddingBlock: ROOM,
    paddingInline: space[4],
    overflow: "hidden",
    overscrollBehavior: "contain",
    // The page's own ground, whole: its text behind the picture would only be in the way.
    backgroundColor: theme.background,
    color: theme.foreground,
    cursor: "zoom-out",
    animationName: appear,
    animationDuration: { base: duration[150], [REDUCED]: "0s" },
    "::backdrop": { backgroundColor: "transparent" },
  }),
  // The window less the room round it, in the picture's own shape.
  large: css({
    minWidth: 0,
    maxWidth: "100%",
    maxHeight: `calc(100dvh - 2 * ${ROOM})`,
    width: "auto",
    height: "auto",
    borderRadius: radius.md,
    boxShadow: `0 0 0 1px ${theme.border}`,
    cursor: "auto",
  }),
  close: css({
    position: "absolute",
    insetBlockStart: space[2],
    insetInlineEnd: space[2],
    display: "grid",
    placeItems: "center",
    width: "2.75rem",
    height: "2.75rem",
    borderRadius: radius.md,
    color: theme.foreground,
    backgroundColor: { base: "transparent", ":hover": theme.muted },
    cursor: "pointer",
  }),
  icon: css({ width: "1.25rem", height: "1.25rem" }),
}
