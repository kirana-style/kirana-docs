import { expect, it } from "vite-plus/test"

import {
  codeSpans,
  readAnatomy,
  readProps,
  readRest,
} from "../src/reference.ts"

const encoded = (value: unknown) => encodeURIComponent(JSON.stringify(value))

it("reads a props table's rows, a row's last entries left out", () => {
  expect(
    readProps(
      encoded([
        ["open", "boolean", "false", "Whether it is open."],
        ["onOpenChange", "(open: boolean) => void"],
        ["children"],
      ])
    )
  ).toEqual({
    rows: [
      {
        name: "open",
        type: "boolean",
        fallback: "false",
        description: "Whether it is open.",
      },
      {
        name: "onOpenChange",
        type: "(open: boolean) => void",
        fallback: "",
        description: "",
      },
      { name: "children", type: "", fallback: "", description: "" },
    ],
  })
  // What is not text in a row is left empty, not written out as "null" or "1".
  expect(readProps(encoded([["size", 1, null, { a: 1 }]])).rows).toEqual([
    { name: "size", type: "", fallback: "", description: "" },
  ])
})

it("has no table and no problem for no rows", () => {
  expect(readProps(undefined)).toEqual({ rows: [] })
  expect(readProps("")).toEqual({ rows: [] })
  expect(readProps(encoded([]))).toEqual({ rows: [] })
})

it("says what is wrong with rows it cannot read", () => {
  // Not URI-encoded, and not JSON.
  expect(readProps("%E0%A4%A")).toEqual({
    rows: [],
    problem: "`rows` is not URI-encoded JSON.",
  })
  expect(readProps("[[open")).toEqual({
    rows: [],
    problem: "`rows` is not URI-encoded JSON.",
  })
  expect(readProps(encoded({ open: "boolean" }))).toEqual({
    rows: [],
    problem: "`rows` is not a list of [name, type, default, description].",
  })
  // The rows that have a name are still given.
  expect(
    readProps(encoded([["open", "boolean"], "size", ["", "string"]]))
  ).toEqual({
    rows: [{ name: "open", type: "boolean", fallback: "", description: "" }],
    problem: "2 of the 3 rows in `rows` have no name.",
  })
  expect(readProps(encoded([[1, "string"]])).problem).toBe(
    "1 of the 1 rows in `rows` has no name."
  )
})

it("cuts a sentence where it has code", () => {
  expect(codeSpans("Sets `open`, then calls `onOpenChange`.")).toEqual([
    { text: "Sets ", code: false },
    { text: "open", code: true },
    { text: ", then calls ", code: false },
    { text: "onOpenChange", code: true },
    { text: ".", code: false },
  ])
  expect(codeSpans("`open` first")).toEqual([
    { text: "open", code: true },
    { text: " first", code: false },
  ])
  expect(codeSpans("No code.")).toEqual([{ text: "No code.", code: false }])
  expect(codeSpans("")).toEqual([])
})

it("reads an anatomy's tree, each part inside the part that holds it", () => {
  expect(
    readAnatomy(
      "Dialog.Root|no element[Dialog.Trigger, Dialog.Portal|no element · at the end of body[Dialog.Popup[Dialog.Title,Dialog.Close|optional]]]"
    )
  ).toEqual({
    parts: [
      {
        label: "Dialog.Root",
        notes: ["no element"],
        element: false,
        parts: [
          { label: "Dialog.Trigger", notes: [], element: true, parts: [] },
          {
            label: "Dialog.Portal",
            notes: ["no element", "at the end of body"],
            element: false,
            parts: [
              {
                label: "Dialog.Popup",
                notes: [],
                element: true,
                parts: [
                  {
                    label: "Dialog.Title",
                    notes: [],
                    element: true,
                    parts: [],
                  },
                  {
                    label: "Dialog.Close",
                    notes: ["optional"],
                    element: true,
                    parts: [],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  })
  // Several parts at the top, a note that has a bar of its own, and names left empty.
  expect(readAnatomy("A,B|x|y,,|only a note, C[,]").parts).toEqual([
    { label: "A", notes: [], element: true, parts: [] },
    { label: "B", notes: ["x|y"], element: true, parts: [] },
    { label: "C", notes: [], element: true, parts: [] },
  ])
})

it("has no picture and no problem for no tree", () => {
  expect(readAnatomy(undefined)).toEqual({ parts: [] })
  expect(readAnatomy("")).toEqual({ parts: [] })
})

it("says a bracket that does not match, and gives what it read", () => {
  const open = readAnatomy("Menu.Root[Menu.Trigger,Menu.Popup[Menu.Item")
  expect(open.problem).toBe("A `[` in `tree` is never closed.")
  expect(open.parts[0]!.parts.map((part) => part.label)).toEqual([
    "Menu.Trigger",
    "Menu.Popup",
  ])
  expect(open.parts[0]!.parts[1]!.parts[0]!.label).toBe("Menu.Item")

  const closed = readAnatomy("Menu.Root[Menu.Trigger]],Menu.Popup")
  expect(closed.problem).toBe("A `]` in `tree` closes nothing.")
  expect(closed.parts.map((part) => part.label)).toEqual(["Menu.Root"])
})

it("reads the parts a picture does not hold", () => {
  expect(readRest("Dialog.Backdrop, Dialog.Description,,")).toEqual([
    "Dialog.Backdrop",
    "Dialog.Description",
  ])
  expect(readRest("")).toEqual([])
  expect(readRest(undefined)).toEqual([])
})
