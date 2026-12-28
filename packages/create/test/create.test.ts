import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test"

import {
  Refusal,
  checkFolder,
  managerFrom,
  packageNameFrom,
  siteNameFrom,
  writeSite,
} from "../src/create.ts"

let top: string
let template: string
let folder: string

const put = (file: string, text: string) => {
  mkdirSync(join(file, ".."), { recursive: true })
  writeFileSync(file, text)
}

beforeEach(() => {
  top = mkdtempSync(join(tmpdir(), "create-kirana-docs-"))
  template = join(top, "template")
  folder = join(top, "acme-docs")
  put(join(template, "kirana-style.lock.json"), "{}")
  put(join(template, "package.json"), '{\n  "name": "my-docs"\n}\n')
  put(join(template, "site.config.ts"), 'const site = {\n  name: "My docs",\n}')
  put(join(template, "README.md"), "# My docs\n\nMy docs is a site.\n")
  put(join(template, "_gitignore"), "node_modules\n")
  put(join(template, "content/docs/index.md"), "# Introduction\n")
})
afterEach(() => rmSync(top, { recursive: true, force: true }))

describe("a site's names", () => {
  it.each([
    ["/work/acme-docs", "Acme docs"],
    ["/work/My_Project.site", "My Project site"],
    ["/work/dokumentasi", "Dokumentasi"],
    ["/work/---", "My docs"],
  ])("calls %s %s", (at, name) => expect(siteNameFrom(at)).toBe(name))

  it.each([
    ["/work/Acme Docs", "acme-docs"],
    ["/work/.hidden", "hidden"],
    ["/work/@scope", "scope"],
    ["/work/ドキュメント", "my-docs"],
  ])("packages %s as %s", (at, name) => expect(packageNameFrom(at)).toBe(name))
})

describe("where a site may go", () => {
  it("is a new folder, an empty one, or one with only a repository in it", () => {
    expect(() => checkFolder(folder)).not.toThrow()
    mkdirSync(folder)
    expect(() => checkFolder(folder)).not.toThrow()
    mkdirSync(join(folder, ".git"))
    expect(() => checkFolder(folder)).not.toThrow()
  })

  it("is never over someone's files, which are named", () => {
    put(join(folder, "b.txt"), "")
    put(join(folder, "a.txt"), "")
    expect(() => checkFolder(folder, "acme-docs")).toThrow(
      new Refusal(
        "acme-docs is not empty (a.txt, b.txt); name a new folder, or an empty one"
      )
    )
    for (const name of ["c", "d", "e", "f", "g"]) put(join(folder, name), "")
    expect(() => checkFolder(folder)).toThrow(
      "(a.txt, b.txt, c, d, e and 2 more)"
    )
  })

  it("is not a file", () => {
    put(folder, "")
    expect(() => checkFolder(folder, "acme-docs")).toThrow(
      new Refusal("acme-docs is a file; name a folder for the site")
    )
  })
})

describe("writing a site", () => {
  const write = (siteName = "Acme") =>
    writeSite({ template, folder, siteName, packageName: "acme-docs" })
  const read = (file: string) => readFileSync(join(folder, file), "utf8")

  it("copies the template, named as the site is", () => {
    expect(write()).toBe(6)
    expect(JSON.parse(read("package.json"))).toEqual({ name: "acme-docs" })
    expect(read("site.config.ts")).toContain('name: "Acme"')
    // The title alone: what follows is the writer's to change.
    expect(read("README.md")).toBe("# Acme\n\nMy docs is a site.\n")
    expect(read("content/docs/index.md")).toBe("# Introduction\n")
  })

  it("gives the ignore file the name npm would not carry", () => {
    write()
    expect(read(".gitignore")).toBe("node_modules\n")
    expect(existsSync(join(folder, "_gitignore"))).toBe(false)
  })

  it("has Yarn keep the packages where TypeScript reads them", () => {
    const options = { template, siteName: "Acme", packageName: "acme-docs" }
    expect(writeSite({ ...options, folder, manager: "yarn" })).toBe(7)
    expect(read(".yarnrc.yml")).toBe("nodeLinker: node-modules\n")
    const other = join(top, "other")
    expect(writeSite({ ...options, folder: other, manager: "npm" })).toBe(6)
    expect(existsSync(join(other, ".yarnrc.yml"))).toBe(false)
  })

  it("takes any name as it is typed", () => {
    write('The "$&" docs')
    expect(read("site.config.ts")).toContain(
      String.raw`name: "The \"$&\" docs"`
    )
    expect(read("README.md")).toMatch(/^# The "\$&" docs\n/)
  })

  it("writes over nothing, whatever happened since the folder was looked at", () => {
    put(join(folder, "content/docs/index.md"), "Mine.")
    expect(() => write()).toThrow(/EEXIST/)
    expect(read("content/docs/index.md")).toBe("Mine.")
    rmSync(folder, { recursive: true })
    put(join(folder, "README.md"), "Mine.")
    expect(() => write()).toThrow(/EEXIST/)
    expect(read("README.md")).toBe("Mine.")
  })

  it("stops before the first file when the template is not whole", () => {
    put(join(template, "README.md"), "# Another title\n")
    expect(() => write()).toThrow("README.md does not say # My docs")
    rmSync(join(template, "kirana-style.lock.json"))
    expect(() => write()).toThrow(Refusal)
    expect(existsSync(folder)).toBe(false)
  })
})

describe("the package manager", () => {
  it.each([
    ["npm/11.5.1 node/v24.11.0 linux x64", "npm install", "npm run dev"],
    ["pnpm/10.2.0 npm/? node/v24.11.0 linux x64", "pnpm install", "pnpm dev"],
    ["yarn/4.9.1 npm/? node/v24.11.0 linux x64", "yarn install", "yarn dev"],
    ["bun/1.5.0 npm/? node/v24.3.0 linux x64", "bun install", "bun run dev"],
    ["constructor/1.0", "npm install", "npm run dev"],
    [undefined, "npm install", "npm run dev"],
  ])("is the one that says %s", (agent, install, dev) =>
    expect(managerFrom(agent)).toMatchObject({ install, dev })
  )
})
