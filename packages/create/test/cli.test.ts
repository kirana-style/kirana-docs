/** The command as it is run: its options, its refusals and what it says, in a process of its own. */
import { spawnSync } from "node:child_process"
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test"

const own = join(import.meta.dirname, "..")
let top: string
let work: string

// The package as it is published, with the one file of its template that only packing adds.
beforeEach(() => {
  top = mkdtempSync(join(tmpdir(), "create-kirana-docs-cli-"))
  work = join(top, "work")
  mkdirSync(work)
  for (const part of ["src", "template", "package.json"])
    cpSync(join(own, part), join(top, "package", part), { recursive: true })
  writeFileSync(join(top, "package/template/kirana-style.lock.json"), "{}")
})
afterEach(() => rmSync(top, { recursive: true, force: true }))

function run(args: string[], cwd = work, env: Record<string, string> = {}) {
  const done = spawnSync(
    process.execPath,
    [join(top, "package/src/cli.ts"), ...args],
    {
      cwd,
      encoding: "utf8",
      env: {
        PATH: process.env.PATH,
        GIT_CEILING_DIRECTORIES: top,
        NODE_NO_WARNINGS: "1",
        ...env,
      },
    }
  )
  return { status: done.status, said: done.stdout, refused: done.stderr }
}

describe("create-kirana-docs", () => {
  it("writes a site with a repository, and says what comes next", () => {
    const { status, said } = run(["acme-docs", "--no-install"])
    expect(status).toBe(0)
    const site = join(work, "acme-docs")
    expect(readFileSync(join(site, "site.config.ts"), "utf8")).toContain(
      'name: "Acme docs"'
    )
    expect(existsSync(join(site, ".git"))).toBe(true)
    expect(said).toContain(
      "Next:\n\n  cd acme-docs\n  npm install\n  npm run dev\n"
    )
  })

  it("writes the whole site when Yarn runs it from inside its archive", () => {
    // What Yarn's file system answers there: a recursive listing whose entries all have the parent ".".
    const archive = join(top, "archive.cjs")
    writeFileSync(
      archive,
      `const fs = require("node:fs")
const list = fs.readdirSync
fs.readdirSync = (folder, options) => {
  const entries = list(folder, options)
  if (options?.recursive && options.withFileTypes)
    for (const entry of entries) entry.parentPath = "."
  return entries
}
require("node:module").syncBuiltinESMExports()
`
    )
    const { status, said } = run(["acme-docs", "--no-install"], work, {
      NODE_OPTIONS: `--require "${archive}"`,
      npm_config_user_agent: "yarn/4.19.0 npm/? node/v24.11.0 linux x64",
    })
    expect(status).toBe(0)
    expect(said).toContain("  yarn install\n  yarn dev\n")
    const site = join(work, "acme-docs")
    for (const file of [".gitignore", ".yarnrc.yml", "content/docs/index.md"])
      expect(existsSync(join(site, file)), file).toBe(true)
    expect(readdirSync(work)).toEqual(["acme-docs"])
  })

  it("takes the defaults where nobody can answer", () => {
    expect(run(["--no-install", "--no-git"]).status).toBe(0)
    expect(readdirSync(work)).toEqual(["my-docs"])
    expect(existsSync(join(work, "my-docs/.git"))).toBe(false)
  })

  it("names the steps for the folder it is in, and the manager that ran it", () => {
    const { said } = run(["my site", "--no-install"], work, {
      npm_config_user_agent: "pnpm/10.2.0 npm/? node/v24.11.0 linux x64",
    })
    expect(said).toContain('  cd "my site"\n  pnpm install\n  pnpm dev\n')
    const here = join(work, "here")
    mkdirSync(here)
    const { said: inPlace } = run([".", "--no-install", "--name", "Acme"], here)
    expect(inPlace).toContain("Next:\n\n  npm install\n")
    expect(readFileSync(join(here, "README.md"), "utf8")).toMatch(/^# Acme\n/)
  })

  it("starts no repository inside another", () => {
    spawnSync("git", ["init", "--quiet"], { cwd: work })
    run(["docs", "--no-install"])
    expect(existsSync(join(work, "docs/package.json"))).toBe(true)
    expect(existsSync(join(work, "docs/.git"))).toBe(false)
  })

  it("installs, and fails when the install does, with the site left as written", () => {
    // A package manager of the test's own: nothing is fetched.
    const bin = join(top, "bin")
    mkdirSync(bin)
    const npm = (code: number) =>
      writeFileSync(
        join(bin, "npm"),
        `#!/bin/sh\necho "asked: $*"\nexit ${code}\n`,
        { mode: 0o755 }
      )
    const env = { PATH: `${bin}:${process.env.PATH}` }
    npm(0)
    const good = run(["good"], work, env)
    expect(good.status).toBe(0)
    expect(good.said).toContain("asked: install")
    expect(good.said).toContain("Next:\n\n  cd good\n  npm run dev\n")
    npm(1)
    const bad = run(["bad"], work, env)
    expect(bad.status).toBe(1)
    expect(bad.refused).toContain("npm install did not finish")
    expect(bad.said).toContain("  cd bad\n  npm install\n  npm run dev\n")
    expect(existsSync(join(work, "bad/package.json"))).toBe(true)
  })

  it.each([
    [["--nmae", "x"], /^create-kirana-docs: .*--nmae.*; --help lists/],
    [["one", "two"], /one directory, not 2 \(one, two\)/],
    [["--name", " "], /--name is empty/],
    [["taken"], /taken is not empty \(file\)/],
  ])("refuses %j in one line, and writes nothing", (args, message) => {
    mkdirSync(join(work, "taken"))
    writeFileSync(join(work, "taken/file"), "")
    const { status, refused } = run(args)
    expect(status).toBe(1)
    expect(refused).toMatch(message)
    expect(refused.trim().split("\n")).toHaveLength(1)
    expect(readdirSync(work)).toEqual(["taken"])
  })

  it("prints its help and its version", () => {
    expect(run(["--help"]).said).toContain("npm create kirana-docs@latest")
    const { version } = JSON.parse(
      readFileSync(join(own, "package.json"), "utf8")
    ) as { version: string }
    expect(run(["-v"]).said.trim()).toBe(version)
  })
})
