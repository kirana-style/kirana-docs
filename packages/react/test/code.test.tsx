import { expect, it, vi } from "vite-plus/test"
import { page, userEvent } from "vite-plus/test/browser"

import {
  commandsOf,
  hintsByLine,
  lineCount,
  longestLine,
  markupLines,
  useCopy,
  withoutRemoved,
} from "../src/code.ts"
import { mount } from "./mount.tsx"

function Copy({ text, copiedFor }: { text: string; copiedFor?: number }) {
  const { copied, failed, copy } = useCopy(copiedFor)
  return (
    <button
      type="button"
      onClick={() => {
        void copy(text).then((done) => {
          document.title = done ? "done" : "not done"
        })
      }}
    >
      {copied ? "Copied" : failed ? "Failed" : "Copy"}
    </button>
  )
}

it("copies the text it is given, and says so for a moment", async () => {
  const written = vi
    .spyOn(navigator.clipboard, "writeText")
    .mockResolvedValue(undefined)
  mount(<Copy text="bun add react" copiedFor={300} />)

  await userEvent.click(page.getByRole("button", { name: "Copy" }))
  await expect.element(page.getByRole("button")).toHaveTextContent("Copied")
  expect(written).toHaveBeenCalledWith("bun add react")
  expect(document.title).toBe("done")
  // Then the button is as it was.
  await expect.element(page.getByRole("button")).toHaveTextContent("Copy")
  await expect.element(page.getByRole("button")).not.toHaveTextContent("Copied")
})

it("says a clipboard that refuses, and throws nothing", async () => {
  vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(
    new DOMException("Not allowed", "NotAllowedError")
  )
  mount(<Copy text="bun add react" copiedFor={300} />)

  await userEvent.click(page.getByRole("button", { name: "Copy" }))
  await expect.element(page.getByRole("button")).toHaveTextContent("Failed")
  expect(document.title).toBe("not done")
  await expect.element(page.getByRole("button")).toHaveTextContent("Copy")
})

it("keeps the newer outcome for its whole moment", async () => {
  const written = vi
    .spyOn(navigator.clipboard, "writeText")
    .mockRejectedValueOnce(new Error("busy"))
    .mockResolvedValue(undefined)
  mount(<Copy text="x" copiedFor={600} />)

  await userEvent.click(page.getByRole("button"))
  await expect.element(page.getByRole("button")).toHaveTextContent("Failed")
  await new Promise((resolve) => setTimeout(resolve, 400))
  await userEvent.click(page.getByRole("button"))
  await expect.element(page.getByRole("button")).toHaveTextContent("Copied")
  expect(written).toHaveBeenCalledTimes(2)
  // The first outcome's moment is over by now, and does not end the second's.
  await new Promise((resolve) => setTimeout(resolve, 350))
  expect(page.getByRole("button").element().textContent).toBe("Copied")
  await expect.element(page.getByRole("button")).toHaveTextContent("Copy")
  await expect.element(page.getByRole("button")).not.toHaveTextContent("Copied")
})

it("takes a session's commands and leaves what they printed", () => {
  const session = [
    "$ bun add react",
    "installed react",
    "",
    "$ vp check",
    "pass",
  ].join("\n")
  expect(commandsOf(session, "console")).toBe("bun add react\nvp check")
  expect(commandsOf(session, "terminal")).toBe("bun add react\nvp check")
  // A session with no command has nothing to take.
  expect(commandsOf("only output", "console")).toBe("")
  // A shell block is all commands, a `$` inside it its own: given whole, without its last newline.
  expect(commandsOf("echo $ HOME\nls\n", "bash")).toBe("echo $ HOME\nls")
  expect(commandsOf("$ literal", "sh")).toBe("$ literal")
})

it("takes a changed block's code as it is after the change", () => {
  const source = "one\ntwo\nthree\n\nfive"
  expect(withoutRemoved(source, "2,4")).toBe("one\nthree\nfive")
  expect(withoutRemoved(source, [1])).toBe("two\nthree\n\nfive")
  // A line the block does not have takes nothing away.
  expect(withoutRemoved(source, "9")).toBe(source)
  // A block that removes nothing is given whole, and one that removes everything as nothing.
  expect(withoutRemoved(source)).toBe(source)
  expect(withoutRemoved("one\ntwo", "1,2")).toBe("")
})

it("counts a block's lines without the empty ones at its end", () => {
  expect(lineCount("one")).toBe(1)
  expect(lineCount("one\ntwo\n\nfour\n\n")).toBe(4)
  expect(lineCount("")).toBe(1)
})

it("measures the longest line of several blocks", () => {
  expect(longestLine("ab\nabcd", "abc")).toBe(4)
  expect(longestLine("ab", "abcde\nx")).toBe(5)
  expect(longestLine()).toBe(0)
})

it("cuts coloured markup into whole lines, a token over two lines closed and opened again", () => {
  expect(markupLines("one")).toEqual(["one"])
  expect(markupLines("")).toEqual([""])
  expect(markupLines('<span class="k">const</span> a\n\nb')).toEqual([
    '<span class="k">const</span> a',
    "",
    "b",
  ])
  // A comment over two lines, inside a line the engine marked out.
  expect(
    markupLines(
      '<span class="l"><span class="c">/* one\n   two */</span> x</span>\n<span class="k">y</span>'
    )
  ).toEqual([
    '<span class="l"><span class="c">/* one</span></span>',
    '<span class="l"><span class="c">   two */</span> x</span>',
    '<span class="k">y</span>',
  ])
  // Every line is whole: as many spans closed as opened.
  for (const line of markupLines('<span class="c">a\nb\nc</span>\nd'))
    expect(line.split("<span").length).toBe(line.split("</span>").length)
})

it("reads a block's hints by line, as a list or as the engine's JSON", () => {
  const hints = [
    { line: 0, text: "flex · gap 8" },
    { line: 2, text: " color red " },
  ]
  const byLine = ["flex · gap 8", undefined, "color red"]
  expect(hintsByLine(hints, 3)).toEqual(byLine)
  expect(hintsByLine(JSON.stringify(hints), 3)).toEqual(byLine)
  // One entry for each line, whatever the hints.
  expect(hintsByLine(undefined, 2)).toEqual([undefined, undefined])
  expect(hintsByLine("[]", 1)).toEqual([undefined])
})

it("leaves out what is no hint of the block, and joins a line's several", () => {
  // Not JSON, and JSON that is no list.
  expect(hintsByLine("{not json", 1)).toEqual([undefined])
  expect(hintsByLine('{"line":0,"text":"x"}', 1)).toEqual([undefined])
  expect(hintsByLine("null", 1)).toEqual([undefined])
  // A line past the end, before the start or between two; no text; another shape.
  expect(
    hintsByLine(
      JSON.stringify([
        { line: 2, text: "past the end" },
        { line: -1, text: "before the start" },
        { line: 0.5, text: "between lines" },
        { line: 0, text: "   " },
        { line: 0 },
        { line: "0", text: "a line that is text" },
        "a word",
        null,
        { line: 1, text: "kept" },
      ]),
      2
    )
  ).toEqual([undefined, "kept"])
  // Several for one line, in their order.
  expect(
    hintsByLine(
      [
        { line: 0, text: "flex" },
        { line: 0, text: "gap 8" },
      ],
      1
    )
  ).toEqual(["flex · gap 8"])
})
