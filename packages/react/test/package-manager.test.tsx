import { hydrateRoot } from "react-dom/client"
import { renderToString } from "react-dom/server"
import { expect, it, vi } from "vite-plus/test"
import { page, userEvent } from "vite-plus/test/browser"

import {
  PACKAGE_MANAGERS,
  choosePackageManager,
  commandMarkup,
  useInstall,
  usePackageManager,
} from "../src/package-manager.ts"
import type { PackageManager } from "../src/package-manager.ts"
import { mount } from "./mount.tsx"

const KEY = "docs-ui:package-manager"

function Picker({
  name,
  managers,
}: {
  name: string
  managers?: readonly PackageManager[]
}) {
  const [manager, choose] = usePackageManager(managers)
  return (
    <section aria-label={name}>
      <output>{manager}</output>
      {(managers ?? PACKAGE_MANAGERS).map((each) => (
        <button key={each} type="button" onClick={() => choose(each)}>
          {name} {each}
        </button>
      ))}
    </section>
  )
}

function Block({ name }: { name: string }) {
  const install = useInstall({ packages: "react", exec: "kirana-style check" })
  return (
    <figure aria-label={name}>
      <pre>{install.source}</pre>
      <code dangerouslySetInnerHTML={{ __html: install.html }} />
    </figure>
  )
}

const chosen = (name: string) =>
  document.querySelector(`[aria-label="${name}"] output`)!.textContent
const button = (name: string) => page.getByRole("button", { name, exact: true })

it("is the first manager until a reader chooses, then theirs everywhere on the page", async () => {
  mount(
    <>
      <Picker name="One" />
      <Picker name="Two" />
      <Block name="Block" />
    </>
  )
  await expect.poll(() => chosen("One")).toBe("npm")
  expect(chosen("Two")).toBe("npm")
  const block = () => document.querySelector('[aria-label="Block"] pre')!
  expect(block().textContent).toBe("npm install react\nnpx kirana-style check")

  await userEvent.click(button("One pnpm"))
  await expect.poll(() => chosen("One")).toBe("pnpm")
  // Every picker and every block follows, and the choice is kept.
  expect(chosen("Two")).toBe("pnpm")
  expect(block().textContent).toBe(
    "pnpm add react\npnpm exec kirana-style check"
  )
  expect(localStorage.getItem(KEY)).toBe("pnpm")

  await userEvent.click(button("Two deno"))
  await expect.poll(() => chosen("One")).toBe("deno")
  expect(block().textContent).toBe(
    "deno add npm:react\ndeno run -A npm:kirana-style check"
  )
})

it("is read from storage by a page opened later, and follows another tab's change", async () => {
  localStorage.setItem(KEY, "bun")
  mount(<Picker name="One" />)
  await expect.poll(() => chosen("One")).toBe("bun")

  // Another tab chose: the browser tells this one with a storage event.
  localStorage.setItem(KEY, "yarn")
  window.dispatchEvent(new StorageEvent("storage", { key: KEY }))
  await expect.poll(() => chosen("One")).toBe("yarn")
})

it("shows the first manager a block offers when the reader's is not among them", async () => {
  localStorage.setItem(KEY, "pnpm")
  mount(
    <>
      <Picker name="All" />
      <Picker name="Few" managers={["vp", "bun"]} />
      <Picker name="None" managers={[]} />
    </>
  )
  await expect.poll(() => chosen("All")).toBe("pnpm")
  expect(chosen("Few")).toBe("vp")
  // A block that offers none still has a command to write.
  expect(chosen("None")).toBe("npm")

  // A choice made in the narrower block is the reader's choice for the site.
  await userEvent.click(button("Few bun"))
  await expect.poll(() => chosen("Few")).toBe("bun")
  expect(chosen("All")).toBe("bun")

  // A value that is no manager at all is no choice.
  localStorage.setItem(KEY, "cargo")
  window.dispatchEvent(new StorageEvent("storage", { key: KEY }))
  await expect.poll(() => chosen("All")).toBe("npm")
})

it("works where storage is refused: the choice is not kept, and nothing throws", async () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw new DOMException("denied", "SecurityError")
  })
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("denied", "SecurityError")
  })
  mount(<Picker name="One" />)
  await expect.poll(() => chosen("One")).toBe("npm")
  expect(() => choosePackageManager("bun")).not.toThrow()
  expect(chosen("One")).toBe("npm")
})

it("hydrates from the server's first manager to the reader's own", async () => {
  localStorage.setItem(KEY, "bun")
  const container = document.createElement("div")
  document.body.append(container)
  container.innerHTML = renderToString(<Picker name="One" />)
  expect(chosen("One")).toBe("npm")
  const errors: unknown[] = []
  const root = hydrateRoot(container, <Picker name="One" />, {
    onRecoverableError: (error) => errors.push(error),
  })
  await expect.poll(() => chosen("One")).toBe("bun")
  expect(errors).toEqual([])
  root.unmount()
})

it("writes commands as a terminal's markup, each after a prompt, its text escaped", async () => {
  expect(commandMarkup([])).toBe("")
  expect(commandMarkup(["npm install react"])).toBe(
    '<span class="th-token th-prompt">$</span> npm install react'
  )
  expect(commandMarkup(['echo "<a & b>"', "ls"])).toBe(
    '<span class="th-token th-prompt">$</span> echo &quot;&lt;a &amp; b&gt;&quot;\n' +
      '<span class="th-token th-prompt">$</span> ls'
  )
  // The markup reads as the commands, prompts aside.
  mount(<Block name="Block" />)
  await expect
    .poll(
      () => document.querySelector('[aria-label="Block"] code')?.textContent
    )
    .toBe("$ npm install react\n$ npx kirana-style check")
})
