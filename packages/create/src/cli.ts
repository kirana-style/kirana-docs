#!/usr/bin/env node
/**
 * `npm create kirana-docs@latest my-docs`: a documentation site in a new folder, ready to run. The
 * files come with this package, so writing them asks nothing of the network, and what they were
 * built with is this package's own version.
 */
import { spawnSync } from "node:child_process"
import { existsSync, mkdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { createInterface } from "node:readline/promises"
import { parseArgs, styleText } from "node:util"

import {
  Refusal,
  checkFolder,
  managerFrom,
  packageNameFrom,
  siteNameFrom,
  writeSite,
} from "./create.ts"

const HELP = `Starts a documentation site.

  npm create kirana-docs@latest [directory] -- [options]
  bun create kirana-docs@latest [directory] [options]

  directory       where to write it (my-docs); "." for this folder, if it is empty

  --name <name>   what the site is called; from the directory's name otherwise
  --yes, -y       ask nothing, and take the defaults
  --no-install    leave out installing the packages
  --no-git        leave out git init
  --help, -h      this text
  --version, -v   the version

With npm, options go after "--".
`

const home = path.resolve(import.meta.dirname, "..")

/** The options as typed; a misspelt one is refused, not ignored. */
function read(args: string[]) {
  try {
    return parseArgs({
      args,
      allowPositionals: true,
      allowNegative: true,
      options: {
        name: { type: "string" },
        yes: { type: "boolean", short: "y" },
        install: { type: "boolean" },
        git: { type: "boolean" },
        help: { type: "boolean", short: "h" },
        version: { type: "boolean", short: "v" },
      },
    })
  } catch (error) {
    // The parser's first sentence names the option; the rest is about its own rules.
    const [said] = (error as Error).message.split(/\.\s/)
    throw new Refusal(`${said!.replace(/\.$/, "")}; --help lists the options`)
  }
}

/** One question, with what an empty answer means. Closing the input is an answer too: stop. */
async function ask(question: string, fallback: string): Promise<string> {
  const lines = createInterface({
    input: process.stdin,
    output: process.stdout,
  })
  try {
    return await new Promise<string>((resolve, reject) => {
      lines.once("close", () => reject(new Refusal("stopped; nothing written")))
      lines
        .question(`${question} ${styleText("dim", `(${fallback})`)} `)
        .then((answer) => resolve(answer.trim() || fallback), reject)
    })
  } finally {
    lines.removeAllListeners("close")
    lines.close()
  }
}

async function main(): Promise<number> {
  const { values, positionals } = read(process.argv.slice(2))
  if (values.help) {
    process.stdout.write(HELP)
    return 0
  }
  if (values.version) {
    const { version } = JSON.parse(
      readFileSync(path.join(home, "package.json"), "utf8")
    ) as { version: string }
    console.log(version)
    return 0
  }
  if (positionals.length > 1)
    throw new Refusal(
      `one directory, not ${positionals.length} (${positionals.join(", ")}); a name with a space goes in quotes`
    )
  if (values.name?.trim() === "") throw new Refusal("--name is empty")

  const asks = !values.yes && process.stdin.isTTY && process.stdout.isTTY
  const directory =
    positionals[0] ??
    (asks ? await ask("Where should the site go?", "my-docs") : "my-docs")
  const folder = path.resolve(directory)
  // Before the next question: an answer is not asked for a folder that cannot be used.
  checkFolder(folder, directory)
  const siteName =
    values.name?.trim() ??
    (asks
      ? await ask("What is it called?", siteNameFrom(folder))
      : siteNameFrom(folder))

  const manager = managerFrom(process.env.npm_config_user_agent)
  mkdirSync(folder, { recursive: true })
  writeSite({
    template: path.join(home, "template"),
    folder,
    siteName,
    packageName: packageNameFrom(folder),
    manager: manager.name,
  })
  console.log(`\n${styleText("bold", siteName)} is in ${folder}`)

  if (values.git !== false) startRepository(folder)

  let installed = false
  if (values.install !== false) {
    console.log(`\n${styleText("dim", manager.install)}`)
    installed = run(manager.install, folder)
    if (!installed)
      console.error(
        `\nThe site is written, but ${manager.install} did not finish. Run it again there.`
      )
  }

  // The folder as a shell here takes it, and quoted where it has to be.
  const where = path.relative(process.cwd(), folder)
  const steps = [
    ...(where
      ? [`cd ${/^[\w./@-]+$/.test(where) ? where : `"${where}"`}`]
      : []),
    ...(installed ? [] : [manager.install]),
    manager.dev,
  ]
  console.log(`\nNext:\n\n${steps.map((step) => `  ${step}`).join("\n")}\n`)
  return values.install !== false && !installed ? 1 : 0
}

/** Runs a command line in the site's folder, its output shown; false when it failed. */
function run(line: string, cwd: string): boolean {
  const [command, ...args] = line.split(" ") as [string, ...string[]]
  // On Windows a package manager is a `.cmd`, which only a shell starts.
  const { status } = spawnSync(command, args, {
    cwd,
    stdio: "inherit",
    shell: process.platform === "win32",
  })
  return status === 0
}

/**
 * `git init`, unless the site is inside a repository already. A machine without git gets a site
 * all the same.
 */
function startRepository(folder: string): void {
  if (existsSync(path.join(folder, ".git"))) return
  const inside = spawnSync("git", ["rev-parse", "--is-inside-work-tree"], {
    cwd: folder,
    encoding: "utf8",
  })
  if (inside.status === 0 || inside.error) return
  spawnSync("git", ["init", "--quiet"], { cwd: folder, stdio: "ignore" })
}

try {
  process.exitCode = await main()
} catch (error) {
  if (!(error instanceof Refusal)) throw error
  console.error(`create-kirana-docs: ${error.message}`)
  process.exitCode = 1
}
