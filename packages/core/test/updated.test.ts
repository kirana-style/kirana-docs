/**
 * The day each page last changed, asked of real git repositories made for each test: apart from
 * the settings and the identity of whoever runs them, with every commit's date given.
 */
import { execFileSync } from "node:child_process"
import {
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rename,
  rm,
  writeFile,
} from "node:fs/promises"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test"

import { generate } from "../src/generate.ts"
import type { DocsConfig } from "../src/generate.ts"
import { updatedDay } from "../src/pages.ts"
import type { PageMeta } from "../src/types.ts"
import { byAddress, lastChanged, readDays } from "../src/updated.ts"

const VARIANTS = [
  { id: "react/base", label: "Base UI", name: "React on Base UI" },
  { id: "vue/ark", label: "Ark UI", name: "Vue on Ark UI" },
].map((variant) => ({ ...variant, headings: [] }))

let top: string
let site: string

beforeEach(async () => {
  top = await realpath(await mkdtemp(join(tmpdir(), "kirana-docs-git-")))
  // The site is a folder of its repository, as in a workspace: git names files from the top.
  site = join(top, "work/apps/docs")
  await mkdir(site, { recursive: true })
  vi.stubEnv("GIT_CONFIG_GLOBAL", join(top, "gitconfig"))
  vi.stubEnv("GIT_CONFIG_NOSYSTEM", "1")
  // No repository above the test's own is found.
  vi.stubEnv("GIT_CEILING_DIRECTORIES", top)
  for (const who of ["AUTHOR", "COMMITTER"]) {
    vi.stubEnv(`GIT_${who}_NAME`, "Test")
    vi.stubEnv(`GIT_${who}_EMAIL`, "test@example.test")
  }
  await writeFile(join(top, "gitconfig"), "[init]\n\tdefaultBranch = main\n")
  await put("content/docs/sections.json", '[{"slug":"start","label":"Start"}]')
  await page("index")
})
afterEach(async () => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
  process.exitCode = 0
  await rm(top, { recursive: true, force: true })
})

async function put(path: string, content: string) {
  const file = join(site, path)
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, content)
}

const page = (name: string, text = "Text.", front = "") =>
  put(
    `content/docs/${name}.md`,
    `---\ntitle: ${name}\ndescription: x\nsection: start\n${front}---\n\n${text}\n`
  )

const git = (args: string[], env: Record<string, string> = {}, cwd = site) =>
  execFileSync("git", args, {
    cwd,
    encoding: "utf8",
    env: { ...process.env, ...env },
    stdio: ["ignore", "pipe", "pipe"],
  })

/** Commits everything as it stands, on a date; the author's is another where one is given. */
function commit(date: string, author = date) {
  git(["add", "-A", "."])
  git(["commit", "--quiet", "-m", "change"], {
    GIT_COMMITTER_DATE: date,
    GIT_AUTHOR_DATE: author,
  })
}

const config = (more: Partial<DocsConfig> = {}): DocsConfig => ({
  root: site,
  typesImport: "@/lib/content",
  generatedBy: "test",
  regenerateCommand: "regenerate",
  site: { url: "https://example.test", fullTitle: "Example", llms: [] },
  lastModified: true,
  ...more,
})

const FILE = "src/generated/updated.gen.ts"
const written = (root = site) => readFile(join(root, FILE), "utf8")
const days = async (root = site) => readDays(await written(root))

/** Generates with the console listened to: what was said of the days, if anything. */
async function run(more?: Partial<DocsConfig>) {
  vi.spyOn(console, "log").mockImplementation(() => {})
  const error = vi.spyOn(console, "error").mockImplementation(() => {})
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
  await generate(config(more))
  const said = warn.mock.calls.flat().join("\n")
  const failed = error.mock.calls.flat().join("\n")
  vi.restoreAllMocks()
  return { said, failed }
}

describe("the day a page last changed", () => {
  it("is its last commit's, in UTC, whatever its name and wherever the site is", async () => {
    await page("start/install")
    await page("start/café menu")
    git(["init", "--quiet"], {}, join(top, "work"))
    // Still the day before in UTC.
    commit("2026-03-02T03:00:00+07:00")
    await page("start/install", "Changed.")
    // The day it came into the history, not the day it was written.
    commit("2026-05-09T12:00:00Z", "2026-04-01T12:00:00Z")
    // A commit that touches no page changes no day.
    await put("readme.txt", "x")
    commit("2026-06-01T12:00:00Z")

    expect((await run()).said).toBe("")
    expect(await days()).toEqual({
      "/docs": "2026-03-01",
      "/docs/start/café menu": "2026-03-01",
      "/docs/start/install": "2026-05-09",
    })
    expect(await written()).toContain(
      "export const UPDATED: Readonly<Record<string, string>> = {"
    )
  })

  it("is written only for a site that asks", async () => {
    git(["init", "--quiet"])
    commit("2026-03-01T12:00:00Z")
    await run({ lastModified: false })
    await expect(written()).rejects.toThrow()
  })

  it("is none for a page not committed, also where one of its name was, and a page gone has no entry", async () => {
    await page("start/gone")
    await page("start/again")
    git(["init", "--quiet"])
    commit("2026-03-01T12:00:00Z")
    await run()
    expect(Object.keys(await days()).sort()).toEqual([
      "/docs",
      "/docs/start/again",
      "/docs/start/gone",
    ])

    await rm(join(site, "content/docs/start/gone.md"))
    await rm(join(site, "content/docs/start/again.md"))
    commit("2026-04-01T12:00:00Z")
    await page("start/again")
    await page("start/new")
    await run()
    expect(await days()).toEqual({ "/docs": "2026-03-01" })
  })

  it("does not depend on a person's own git settings, or on the hook it runs in", async () => {
    await writeFile(
      join(top, "gitconfig"),
      "[init]\n\tdefaultBranch = main\n[log]\n\tshowRoot = false\n\tfollow = true\n\tshowSignature = true\n[color]\n\tui = always\n[diff]\n\trenames = copies\n"
    )
    await page("start/install")
    git(["init", "--quiet"], {}, join(top, "work"))
    commit("2026-03-01T12:00:00Z")
    // As git sets them for the commands of a hook.
    vi.stubEnv("GIT_DIR", join(top, "work/.git"))
    vi.stubEnv("GIT_INDEX_FILE", join(top, "work/.git/index"))
    expect((await run()).said).toBe("")
    expect(await days()).toEqual({
      "/docs": "2026-03-01",
      "/docs/start/install": "2026-03-01",
    })
  })

  it("stops reading the log once every file has a day", async () => {
    git(["init", "--quiet"])
    commit("2026-03-01T12:00:00Z")
    await page("index", "Changed.")
    commit("2026-04-01T12:00:00Z")
    expect(await lastChanged(join(site, "content/docs"), ["index.md"])).toEqual(
      {
        days: new Map([["index.md", "2026-04-01"]]),
      }
    )
  })
})

describe("a source published per variant", () => {
  const variants = "variants: [react/base, vue/ark]\n"

  it("has one day at its shared address, until an override has its own", async () => {
    await page("start/button", "Both.", variants)
    git(["init", "--quiet"])
    commit("2026-03-01T12:00:00Z")
    await run({ variants: VARIANTS })
    expect(await days()).toEqual({
      "/docs": "2026-03-01",
      "/docs/start/button": "2026-03-01",
    })

    // Not committed, the override has no day, and does not borrow the source's.
    await put("content/docs/start/button/vue-ark.md", "Vue's own.\n")
    await run({ variants: VARIANTS })
    expect(await days()).toEqual({
      "/docs": "2026-03-01",
      "/docs/start/react/base/button": "2026-03-01",
    })

    commit("2026-04-01T12:00:00Z")
    await run({ variants: VARIANTS })
    expect(await days()).toEqual({
      "/docs": "2026-03-01",
      "/docs/start/react/base/button": "2026-03-01",
      "/docs/start/vue/ark/button": "2026-04-01",
    })
    // The manifest says once where the pages come from, and per page what is its own.
    const manifest = (
      await readFile(join(site, "src/generated/content.gen.ts"), "utf8")
    ).replace(/\s+/g, "")
    expect(manifest).toContain(
      '["react/base","/docs/start/react/base/button",{"file":"content/docs/start/button.md"}]'
    )
    expect(manifest).toContain(
      '["vue/ark","/docs/start/vue/ark/button",{"file":"content/docs/start/button/vue-ark.md"}]'
    )
  })

  it("is read back by any of its pages", () => {
    const of = (id: string): PageMeta => ({
      href: `/docs/${id}/button`,
      title: "Button",
      description: "",
      section: "start",
      order: 1,
      variant: {
        id,
        label: id,
        name: id,
        of: "/docs/button",
        default: id === "react/base",
        siblings: [],
      },
    })
    const pages = [of("react/base"), of("vue/ark")]
    const { variant: _variant, ...plain } = of("react/base")
    const same = byAddress(pages, () => "2026-03-01")
    expect(same).toEqual({ "/docs/button": "2026-03-01" })
    expect(pages.map((each) => updatedDay(same, each))).toEqual([
      "2026-03-01",
      "2026-03-01",
    ])
    const one = byAddress(pages, (each) =>
      each.variant!.default ? "2026-03-01" : undefined
    )
    expect(pages.map((each) => updatedDay(one, each))).toEqual([
      "2026-03-01",
      undefined,
    ])
    expect(updatedDay({ [plain.href]: "2026-05-01" }, plain)).toBe("2026-05-01")
    expect(updatedDay({}, plain)).toBeUndefined()
  })
})

describe("where git cannot tell the day", () => {
  /** A site with days written, and a page changed since. */
  async function dated() {
    await page("start/gone")
    git(["init", "--quiet"])
    commit("2026-03-01T12:00:00Z")
    await run()
    await rm(join(site, "content/docs/start/gone.md"))
    await page("start/new")
    commit("2026-04-01T12:00:00Z")
  }

  it("keeps the days it has in a shallow clone, less a page that is gone", async () => {
    await dated()
    const clone = join(top, "clone")
    git(["clone", "--quiet", "--depth", "1", `file://${site}`, clone])
    const { said } = await run({ root: clone })
    expect(said).toBe(
      "content: the days in src/generated/updated.gen.ts stay as they were: a shallow clone has no dates for them"
    )
    // The clone's one commit is of April, and seems to have written every page.
    expect(await days(clone)).toEqual({ "/docs": "2026-03-01" })
  })

  it("keeps them with no repository, and with no git", async () => {
    await dated()
    const kept = { "/docs": "2026-03-01" }
    await rename(join(site, ".git"), join(top, "away"))
    expect((await run()).said).toContain("git finds no repository")
    expect(await days()).toEqual(kept)

    vi.stubEnv("PATH", join(top, "nothing"))
    expect((await run()).said).toContain("git is not installed")
    expect(await days()).toEqual(kept)
  })

  it("has no day for anything before the first commit, and nothing to say of it", async () => {
    git(["init", "--quiet"])
    expect((await run()).said).toBe("")
    expect(await days()).toEqual({})
  })

  it("writes a file with no days where there was none, so the site's import resolves", async () => {
    expect((await run()).said).toContain("git finds no repository")
    expect(await days()).toEqual({})
    expect(await written()).toContain("= {}")
  })

  it("reads days a formatter has been over", () => {
    expect(
      readDays('export const UPDATED = {\n  "/docs": "2026-03-01",\n}\n')
    ).toEqual({ "/docs": "2026-03-01" })
  })
})

describe("a check", () => {
  it("does not mind another day, and asks nothing of git", async () => {
    git(["init", "--quiet"])
    commit("2026-03-01T12:00:00Z")
    await run()
    const before = await written()
    await page("index", "Text.", "order: 100\n")
    await page("index")
    git(["commit", "--quiet", "--amend", "--no-edit"], {
      GIT_COMMITTER_DATE: "2026-05-01T12:00:00Z",
    })
    vi.stubEnv("PATH", join(top, "nothing"))
    process.exitCode = 0
    expect(await run({ check: true })).toEqual({ said: "", failed: "" })
    expect(process.exitCode).toBe(0)
    expect(await written()).toBe(before)
  })

  it("fails where the file is missing, and writes none", async () => {
    git(["init", "--quiet"])
    commit("2026-03-01T12:00:00Z")
    await run()
    await rm(join(site, FILE))
    expect((await run({ check: true })).failed).toContain(FILE)
    expect(process.exitCode).toBe(1)
    await expect(written()).rejects.toThrow()
  })
})
