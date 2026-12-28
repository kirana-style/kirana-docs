import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import type { AddressInfo } from "node:net"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { build, createLogger, createServer } from "vite-plus"
import type { InlineConfig, ViteDevServer } from "vite-plus"
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test"

import * as generator from "../src/generate.ts"
import type { DocsConfig } from "../src/generate.ts"
import { docs } from "../src/vite.ts"

vi.mock("../src/generate.ts", { spy: true })

const page = (text: string, more = "") =>
  `---\ntitle: Start\ndescription: How to start.\nsection: start\n${more}---\n\n# Start\n\n${text}\n`

let root: string
let config: DocsConfig
const at = (file: string) => join(root, file)
const write = (file: string, text: string) => {
  mkdirSync(join(at(file), ".."), { recursive: true })
  writeFileSync(at(file), text)
}
const twin = () => readFileSync(at("public/docs/index.md"), "utf8")

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "kirana-docs-vite-"))
  config = {
    root,
    typesImport: "@kirana-docs/core/types",
    generatedBy: "the test",
    regenerateCommand: "nothing",
    site: {
      url: "https://docs.test",
      llms: ["# Test"],
      fullTitle: "# Test",
    },
  }
  write("content/docs/sections.json", '[{ "slug": "start", "label": "Start" }]')
  write("content/docs/index.md", page("First words."))
  // What an app does with it: a page is a module that reads what was generated.
  write(
    "main.js",
    'import { PAGES } from "./src/generated/content.gen.ts"\nconsole.log(PAGES[0].title)\n'
  )
  vi.spyOn(console, "log").mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.mocked(generator.generate).mockReset()
  rmSync(root, { recursive: true, force: true })
})

const app = (more: InlineConfig = {}): InlineConfig => ({
  root,
  configFile: false,
  logLevel: "silent",
  plugins: [docs(config)],
  ...more,
})

describe("a build", () => {
  const bundle = () =>
    build(
      app({
        build: {
          write: false,
          rolldownOptions: { input: at("main.js") },
        },
      })
    )

  it("writes the content before a module asks for it", async () => {
    await bundle()
    expect(twin()).toContain("First words.")
    expect(generator.generate).toHaveBeenCalledTimes(1)
  })

  it("stops at a mistake, and says where it is", async () => {
    write("content/docs/index.md", page("First words.", "oder: 1\n"))
    await expect(bundle()).rejects.toThrow(/content\/docs\/index\.md:5: .*oder/)
  })
})

type Sent = {
  type: string
  err?: { message: string; stack: string; plugin: string }
}

describe("the dev server", { timeout: 20_000 }, () => {
  let server: ViteDevServer
  let errors: string[]
  const sockets: WebSocket[] = []

  /** An open page: what the server tells it, in order. */
  async function openPage(): Promise<Sent[]> {
    const { port } = server.httpServer!.address() as AddressInfo
    const socket = new WebSocket(
      `ws://127.0.0.1:${port}/?token=${server.config.webSocketToken}`,
      "vite-hmr"
    )
    sockets.push(socket)
    const sent: Sent[] = []
    socket.addEventListener("message", (event) => {
      const message = JSON.parse(String(event.data)) as Sent
      if (message.type !== "ping") sent.push(message)
    })
    await vi.waitFor(() =>
      expect(sent).toContainEqual(
        expect.objectContaining({ type: "connected" })
      )
    )
    return sent
  }
  const reloads = (sent: Sent[]) =>
    sent.filter(({ type }) => type === "full-reload").length
  const mistakes = (sent: Sent[]) => sent.filter(({ type }) => type === "error")
  /** Longer than a change takes to settle, so what must not happen would have. */
  const quiet = () => new Promise((done) => setTimeout(done, 400))

  async function start() {
    errors = []
    const logger = createLogger("silent")
    logger.error = (message) => void errors.push(message)
    server = await createServer(
      app({
        customLogger: logger,
        optimizeDeps: { noDiscovery: true },
        server: { host: "127.0.0.1", port: 0 },
      })
    )
    await server.listen()
    // The watcher tells what was there first as added, and those are read as one change.
    await quiet()
    vi.mocked(generator.generate).mockClear()
  }

  afterEach(async () => {
    for (const socket of sockets.splice(0)) socket.close()
    await server.close()
  })

  it("has the content written before it answers", async () => {
    server = await createServer(app({ server: { middlewareMode: true } }))
    expect(twin()).toContain("First words.")
  })

  it("follows an edit: new content on the server, and one reload of the page", async () => {
    await start()
    const read = async () =>
      (await server.transformRequest("/src/generated/content.gen.ts"))!.code
    expect(await read()).toContain("How to start.")
    const sent = await openPage()

    write(
      "content/docs/index.md",
      page("Second words.").replace("How to start.", "Another way.")
    )
    await vi.waitFor(() => expect(reloads(sent)).toBe(1), 5000)
    expect(twin()).toContain("Second words.")
    expect(await read()).toContain("Another way.")
    await quiet()
    expect(reloads(sent)).toBe(1)
    expect(sent.filter(({ type }) => type === "update")).toEqual([])
  })

  it("reloads the page once all of it is written, however long that takes", async () => {
    await start()
    await server.transformRequest("/src/generated/content.gen.ts")
    const sent = await openPage()
    const { generate } =
      await vi.importActual<typeof generator>("../src/generate.ts")
    let finish = () => {}
    vi.mocked(generator.generate).mockImplementation(async (given) => {
      const written = await generate(given)
      await new Promise<void>((done) => (finish = done))
      return written
    })
    write(
      "content/docs/index.md",
      page("Second words.").replace("How to start.", "Another way.")
    )
    await vi.waitFor(() => expect(twin()).toContain("Second words."), 5000)
    // Vite has seen the files by now, and the generator is not done.
    await quiet()
    expect(reloads(sent)).toBe(0)
    finish()
    await vi.waitFor(() => expect(reloads(sent)).toBe(1), 5000)
    await quiet()
    expect(reloads(sent)).toBe(1)
  })

  it("takes many changes as one, and leaves other files alone", async () => {
    await start()
    for (const name of ["a", "b", "c", "d"])
      write(`content/docs/${name}.md`, page(name))
    await vi.waitFor(
      () => expect(existsSync(at("public/docs/d.md"))).toBe(true),
      5000
    )
    await quiet()
    expect(generator.generate).toHaveBeenCalledTimes(1)

    write("content/docs/notes.txt", "Not a page.")
    write("elsewhere.md", "Not content.")
    await quiet()
    expect(generator.generate).toHaveBeenCalledTimes(1)
  })

  it("runs once at a time, and again for what changed meanwhile", async () => {
    await start()
    let running = 0
    let most = 0
    let release = () => {}
    vi.mocked(generator.generate).mockImplementation(async () => {
      most = Math.max(most, ++running)
      await new Promise<void>((done) => (release = done))
      running--
    })
    const calls = () => vi.mocked(generator.generate).mock.calls.length
    write("content/docs/index.md", page("One."))
    await vi.waitFor(() => expect(calls()).toBe(1), 5000)
    write("content/docs/index.md", page("Two."))
    await quiet()
    write("content/docs/index.md", page("Three."))
    await quiet()
    expect(calls()).toBe(1)
    release()
    await vi.waitFor(() => expect(calls()).toBe(2), 5000)
    release()
    await quiet()
    expect(calls()).toBe(2)
    expect(most).toBe(1)
  })

  it("shows a mistake, goes on, and comes back when it is mended", async () => {
    await start()
    const sent = await openPage()

    write("content/docs/index.md", page("First words.", "oder: 1\n"))
    await vi.waitFor(() => expect(mistakes(sent)).toHaveLength(1), 5000)
    expect(mistakes(sent)[0]!.err).toMatchObject({
      message: expect.stringContaining("content/docs/index.md:5"),
      stack: "",
      plugin: "kirana-docs",
    })
    expect(errors.join()).toContain("content/docs/index.md:5")
    expect(reloads(sent)).toBe(0)

    // A page opened now is told as well.
    const later = await openPage()
    await vi.waitFor(() => expect(mistakes(later)).toHaveLength(1))

    // Mended to what it was: nothing generated changes, and the page still has to come back.
    write("content/docs/index.md", page("First words."))
    await vi.waitFor(() => expect(reloads(sent)).toBe(1), 5000)
    await quiet()
    expect(reloads(later)).toBe(1)
    expect(mistakes(await openPage())).toEqual([])
  })

  it("starts with a mistake in a page, and says it to the first page opened", async () => {
    write("content/docs/sections.json", "[{")
    await start()
    const sent = await openPage()
    await vi.waitFor(() => expect(mistakes(sent)).toHaveLength(1))
    expect(mistakes(sent)[0]!.err!.message).toMatch(
      /^content\/docs\/sections\.json: /
    )
    write(
      "content/docs/sections.json",
      '[{ "slug": "start", "label": "Start" }]'
    )
    await vi.waitFor(() => expect(reloads(sent)).toBe(1), 5000)
    expect(twin()).toContain("First words.")
  })

  it("leaves the app's own modules to Vite", async () => {
    await start()
    await server.transformRequest("/main.js")
    const sent = await openPage()
    write("main.js", "console.log('changed')\n")
    await vi.waitFor(() => expect(sent.length).toBeGreaterThan(1), 5000)
    expect(generator.generate).not.toHaveBeenCalled()
  })
})
