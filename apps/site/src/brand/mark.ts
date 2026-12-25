/**
 * The petal K's drawing, in the brand's blue (the Ocean set: cyan, blue and
 * indigo, a gradient a part), as the header's mark draws it (`brand.tsx`).
 */
export type Part = "stem" | "leg" | "arm"

/** The three parts, in the order they are painted: the arm lies over the stem and the leg's tip. */
export const PARTS: { part: Part; d: string }[] = [
  {
    part: "stem",
    d: "M0 16.5829L0 0A5 5 0 0 1 5 5L5 8.8131A55 55 0 0 0 1.1191 13.9874A8 8 0 0 0 0 16.5829Z",
  },
  {
    part: "leg",
    d: "M8.4322 9.8213L13.9389 13.8222A5 5 0 0 1 16 17.8673L16 21.5L7.3023 15.1808A3 3 0 0 1 8.4322 9.8213Z",
  },
  {
    part: "arm",
    d: "M0 16.5829A8 8 0 0 1 1.1191 13.9874A55 55 0 0 1 9.2279 4.3493A8 8 0 0 1 12.6708 2.4335A13 13 0 0 1 16 2A8 8 0 0 1 15.2857 5.3043A5 5 0 0 1 12.8439 7.7713L4.2366 11.7819A8 8 0 0 0 0 16.5829Z",
  },
]

/** Each part's gradient: its vector in the mark's units, and its two stops (the Ocean set). */
export const GRADIENTS: Record<
  Part,
  { x1: number; y1: number; x2: number; y2: number; from: string; to: string }
> = {
  stem: {
    x1: 0.047,
    y1: 16,
    x2: 4.812,
    y2: 0.824,
    from: "#06B6D4",
    to: "#A5F3FC",
  },
  leg: {
    x1: 20.603,
    y1: 22.374,
    x2: 8.177,
    y2: 23.621,
    from: "#6366F1",
    to: "#A5B4FC",
  },
  arm: {
    x1: 5.596,
    y1: 5.935,
    x2: 9.739,
    y2: 11.229,
    from: "#3B82F6",
    to: "#93C5FD",
  },
}
