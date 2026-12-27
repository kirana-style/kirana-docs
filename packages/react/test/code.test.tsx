import { expect, it, vi } from "vite-plus/test"
import { page, userEvent } from "vite-plus/test/browser"

import { commandsOf, lineCount, longestLine, useCopy } from "../src/code.ts"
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
