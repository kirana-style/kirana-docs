import { expect, it } from "vite-plus/test"
import { userEvent } from "vite-plus/test/browser"

import { useBannerOffset, useSidebarCollapse } from "../src/layout.ts"
import { mount } from "./mount.tsx"

function Frame({ hotkey }: { hotkey?: boolean }) {
  const { collapsed, toggle } = useSidebarCollapse(hotkey)
  return (
    <>
      <output>{collapsed ? "rail" : "open"}</output>
      <button type="button" onClick={toggle}>
        Toggle
      </button>
      <input aria-label="Name" />
    </>
  )
}

const shown = () => document.querySelector("output")?.textContent
const stored = () => localStorage.getItem("docs-ui:sidebar-collapsed")

it("folds the sidebar and opens it again, and keeps the choice", async () => {
  mount(<Frame />)
  await expect.poll(shown).toBe("open")
  await userEvent.click(document.querySelector("button")!)
  await expect.poll(shown).toBe("rail")
  expect(stored()).toBe("1")
  await userEvent.click(document.querySelector("button")!)
  await expect.poll(shown).toBe("open")
  expect(stored()).toBe("0")
})

it("does the same with Ctrl+B and ⌘B, from anywhere a reader is not typing", async () => {
  const { render, unmount } = mount(<Frame />)
  await expect.poll(shown).toBe("open")
  await userEvent.keyboard("{Control>}b{/Control}")
  await expect.poll(shown).toBe("rail")
  await userEvent.keyboard("{Meta>}B{/Meta}")
  await expect.poll(shown).toBe("open")

  // The letter alone, with another modifier, held down, or typed in a field: left alone.
  await userEvent.keyboard("b")
  await userEvent.keyboard("{Control>}{Shift>}b{/Shift}{/Control}")
  await userEvent.keyboard("{Control>}{Alt>}b{/Alt}{/Control}")
  await userEvent.keyboard("{Control>}x{/Control}")
  window.dispatchEvent(
    new KeyboardEvent("keydown", { key: "b", ctrlKey: true, repeat: true })
  )
  document.querySelector("input")!.focus()
  await userEvent.keyboard("{Control>}b{/Control}")
  expect(shown()).toBe("open")
  ;(document.activeElement as HTMLElement).blur()

  // A choice made in another tab since the last render is what the key starts from.
  localStorage.setItem("docs-ui:sidebar-collapsed", "1")
  await userEvent.keyboard("{Control>}b{/Control}")
  expect(stored()).toBe("0")

  // A second layout on the page leaves the key to the first, and nothing listens once it is gone.
  render(<Frame hotkey={false} />)
  await userEvent.keyboard("{Control>}b{/Control}")
  expect(stored()).toBe("0")
  unmount()
  await userEvent.keyboard("{Control>}b{/Control}")
  expect(stored()).toBe("0")
})

function Strip({
  banner = true,
  height = 60,
}: {
  banner?: boolean
  height?: number
}) {
  const { frame, banner: strip } = useBannerOffset<
    HTMLDivElement,
    HTMLDivElement
  >()
  return (
    <div ref={frame} data-frame>
      {banner ? <div ref={strip} data-banner style={{ height }} /> : null}
      <div style={{ height: 3000 }} />
    </div>
  )
}

const offset = () =>
  document
    .querySelector<HTMLElement>("[data-frame]")!
    .style.getPropertyValue("--docs-banner")

it("says how much of the strip above the bar is still on screen", async () => {
  const { render, unmount } = mount(<Strip />)
  await expect.poll(offset).toBe("60px")

  window.scrollTo(0, 25)
  await expect.poll(offset).toBe("35px")
  // Scrolled away: nothing of it is left, and never less than nothing.
  window.scrollTo(0, 400)
  await expect.poll(offset).toBe("0px")
  window.scrollTo(0, 0)
  await expect.poll(offset).toBe("60px")

  // The strip grows, as when its words wrap.
  render(<Strip height={90} />)
  await expect.poll(offset).toBe("90px")

  // No strip: nothing is said, and what was said is taken back.
  render(<Strip banner={false} />)
  await expect.poll(offset).toBe("")
  window.scrollTo(0, 10)
  window.dispatchEvent(new Event("scroll"))
  expect(offset()).toBe("")

  const frame = document.querySelector<HTMLElement>("[data-frame]")!
  render(<Strip />)
  await expect.poll(offset).not.toBe("")
  unmount()
  expect(frame.style.getPropertyValue("--docs-banner")).toBe("")
})
