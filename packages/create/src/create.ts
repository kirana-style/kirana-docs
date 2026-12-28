/**
 * What the command does to a folder, apart from the asking and the printing (`cli.ts`): whether a
 * site may go there, what it is called, and its files, written from the template this package
 * carries. Nothing here deletes a file or writes over one.
 */
import {
  copyFileSync,
  constants,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from "node:fs"
import path from "node:path"

/** An answer a person can act on: said in one line, with no stack. */
export class Refusal extends Error {}

/**
 * Files the package carries under another name. npm reads a `.gitignore` inside a package as the
 * package's own rules, leaves out what it names, and renames the file.
 */
const RENAMED: Readonly<Record<string, string>> = { _gitignore: ".gitignore" }

/** What the template calls the site and its package, which a new site has in its own words. */
const TEMPLATE_SITE = "My docs"
const TEMPLATE_PACKAGE = "my-docs"

/** A folder's name as a site is called by it: `acme-docs` is "Acme docs". */
export function siteNameFrom(folder: string): string {
  const words = path
    .basename(path.resolve(folder))
    .replace(/[-_.\s]+/g, " ")
    .trim()
  return words ? words[0]!.toUpperCase() + words.slice(1) : TEMPLATE_SITE
}

/** A folder's name as npm takes a package's: lower case, with no space and no leading mark. */
export function packageNameFrom(folder: string): string {
  return (
    path
      .basename(path.resolve(folder))
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, "-")
      .replace(/^[-._]+|[-._]+$/g, "") || TEMPLATE_PACKAGE
  )
}

/** Stops unless a site can be written to `folder` with nothing of someone's in its way. */
export function checkFolder(folder: string, shown = folder): void {
  if (!existsSync(folder)) return
  if (!statSync(folder).isDirectory())
    throw new Refusal(`${shown} is a file; name a folder for the site`)
  const found = readdirSync(folder)
    .filter((name) => name !== ".git")
    .sort()
  if (found.length === 0) return
  const named = found.slice(0, 5).join(", ")
  const more = found.length > 5 ? ` and ${found.length - 5} more` : ""
  throw new Refusal(
    `${shown} is not empty (${named}${more}); name a new folder, or an empty one`
  )
}

/**
 * What Yarn is told in a site it starts. Its default keeps the packages in archives, where
 * TypeScript and editors find no types without a set-up of their own.
 */
const YARN = "nodeLinker: node-modules\n"

/**
 * Every file under a folder, by its path from there. Folder by folder and by name alone: Yarn runs
 * this package from inside its archive, where a recursive listing gives every entry the parent `.`.
 */
function filesIn(folder: string, from = ""): string[] {
  return readdirSync(path.join(folder, from)).flatMap((name) => {
    const file = path.join(from, name)
    return statSync(path.join(folder, file)).isDirectory()
      ? filesIn(folder, file)
      : [file]
  })
}

/** Writes the site's files, and returns how many. */
export function writeSite(options: {
  /** The completed template, as the published package holds it. */
  template: string
  folder: string
  siteName: string
  packageName: string
  /** The package manager the site starts with. */
  manager?: Manager
}): number {
  const { template, folder, siteName, packageName, manager } = options
  // The repository's own copy has neither the components nor real versions in it.
  if (!existsSync(path.join(template, "kirana-style.lock.json")))
    throw new Refusal(
      "the template is not complete: this command runs from the published package"
    )

  /** A file with the template's words in it, each of which has to be there. */
  const filled = (file: string, replaced: readonly [string, string][]) => {
    let text = readFileSync(path.join(template, file), "utf8")
    for (const [from, to] of replaced) {
      if (!text.includes(from))
        throw new Error(`the template's ${file} does not say ${from}`)
      // A function, so a `$` in a name is a letter like another.
      text = text.replace(from, () => to)
    }
    return text
  }
  const own = new Map([
    [
      "package.json",
      filled("package.json", [
        [`"name": "${TEMPLATE_PACKAGE}"`, `"name": "${packageName}"`],
      ]),
    ],
    [
      "site.config.ts",
      filled("site.config.ts", [
        [`name: "${TEMPLATE_SITE}"`, `name: ${JSON.stringify(siteName)}`],
      ]),
    ],
    [
      "README.md",
      filled("README.md", [[`# ${TEMPLATE_SITE}`, `# ${siteName}`]]),
    ],
  ])

  const files = filesIn(template)
  for (const file of files) {
    const name = path.basename(file)
    const to = path.join(folder, path.dirname(file), RENAMED[name] ?? name)
    mkdirSync(path.dirname(to), { recursive: true })
    // Both ways of writing refuse a file that is already there.
    const text = own.get(file)
    if (text === undefined)
      copyFileSync(path.join(template, file), to, constants.COPYFILE_EXCL)
    else writeFileSync(to, text, { flag: "wx" })
  }
  if (manager !== "yarn") return files.length
  writeFileSync(path.join(folder, ".yarnrc.yml"), YARN, { flag: "wx" })
  return files.length + 1
}

export type Manager = "npm" | "pnpm" | "yarn" | "bun"

const COMMANDS: Record<Manager, { install: string; dev: string }> = {
  npm: { install: "npm install", dev: "npm run dev" },
  pnpm: { install: "pnpm install", dev: "pnpm dev" },
  yarn: { install: "yarn install", dev: "yarn dev" },
  bun: { install: "bun install", dev: "bun run dev" },
}

/**
 * The package manager running the command, from what each says of itself in
 * `npm_config_user_agent` (`pnpm/10.2.0 npm/? node/v24.11.0 linux x64`); npm for any other.
 */
export function managerFrom(agent: string | undefined): {
  name: Manager
  install: string
  dev: string
} {
  const said = agent?.split("/")[0] ?? ""
  const name = Object.hasOwn(COMMANDS, said) ? (said as Manager) : "npm"
  return { name, ...COMMANDS[name] }
}
