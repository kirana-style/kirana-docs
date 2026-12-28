/**
 * The generator in a site's Vite: `docs(config)` writes the content before a build and before the
 * dev server answers, and again whenever a file of the content folder changes. The open page then
 * reloads. A mistake in a page stops a build; in development it is shown in the terminal and over
 * the page, the server goes on, and the page comes back once the file is mended.
 *
 *   plugins: [docs(config), …]   // the configuration `generate()` takes
 */
import { join, resolve, sep } from "node:path"

import { generate } from "./generate.ts"
import type { DocsConfig } from "./generate.ts"

// What is read of Vite, written out rather than imported: the engine loads and type-checks where
// there is no Vite, and the plugin fits whichever copy of it a project has.
type Module = { readonly file: string | null }
type Environment = {
  readonly name: string
  readonly moduleGraph: {
    invalidateModule: (module: never) => void
  }
}
type Failure = {
  type: "error"
  err: { message: string; stack: string; plugin: string }
}
type Message = { type: "full-reload" } | Failure
type Server = {
  readonly watcher: {
    add: (path: string) => unknown
    on: (
      event: "all",
      listener: (event: string, path: string) => void
    ) => unknown
  }
  readonly ws: {
    readonly clients: { readonly size: number }
    send: (payload: Message) => void
    on: (event: "connection", listener: () => void) => unknown
  }
  readonly config: { readonly logger: { error: (message: string) => void } }
}

/** The plugin, as `plugins` takes it. */
export type DocsPlugin = {
  name: string
  enforce: "pre"
  configResolved: (config: { readonly command: "build" | "serve" }) => void
  buildStart: {
    order: "pre"
    sequential: true
    handler: () => Promise<void>
  }
  configureServer: (server: Server) => Promise<void>
  hotUpdate: {
    order: "post"
    handler: (
      this: { environment: Environment },
      update: { file: string; modules: readonly Module[] }
    ) => [] | undefined
  }
}

/** How long a change waits for the next one: an editor saves in several steps, a tool many files. */
const SETTLE = 60

const NAME = "kirana-docs"

export function docs(config: DocsConfig): DocsPlugin {
  const inside = (folder: string) => {
    const start = resolve(folder) + sep
    return (file: string) => resolve(file).startsWith(start)
  }
  const contentDir = config.contentDir ?? join(config.root, "content")
  const inContent = inside(contentDir)
  const isGenerated = inside(
    config.generatedDir ?? join(config.root, "src/generated")
  )
  let building = false
  let built = false
  let reload = () => {}

  return {
    name: NAME,
    enforce: "pre",

    configResolved({ command }) {
      building = command === "build"
    },

    // Before any module is read, and once: a site is built for the browser and for its server.
    buildStart: {
      order: "pre",
      sequential: true,
      async handler() {
        if (!building || built) return
        built = true
        await generate(config)
      },
    },

    async configureServer(server) {
      let failure: Failure | undefined
      let running: Promise<void> | undefined
      let again = false
      let reloads = false

      /**
       * To the pages that are open. With none, Vite keeps a message for the first to come: a page
       * read a moment ago would load twice for what was written before it.
       */
      const tell = (message: Message) => {
        if (server.ws.clients.size > 0) server.ws.send(message)
      }

      async function write() {
        try {
          await generate(config)
        } catch (error) {
          const { message } = error as Error
          failure = {
            type: "error",
            // The stack is the generator's own, and says nothing of the page.
            err: { message, stack: "", plugin: NAME },
          }
          server.config.logger.error(`\n${message}\n`)
          tell(failure)
          return
        }
        if (!failure) return
        // Mended, perhaps to what was written before the mistake: then no file changes, and
        // nothing else takes the message off the page.
        failure = undefined
        reload()
      }

      /** One run at a time: a change during one is read by the next. */
      function run(): Promise<void> {
        if (running) {
          again = true
          return running
        }
        running = (async () => {
          do {
            again = false
            await write()
          } while (again)
        })().finally(() => {
          running = undefined
          if (!reloads) return
          reloads = false
          reload()
        })
        return running
      }

      // Vite tells of the first files while the last are still being written: a page that came back
      // then would read some of each.
      reload = settled(() => {
        if (running) reloads = true
        else if (!failure) tell({ type: "full-reload" })
      })
      const changed = settled(() => void run())
      server.watcher.add(contentDir)
      server.watcher.on("all", (_event, file) => {
        if (inContent(file) && /\.(?:md|json)$/.test(file)) changed()
      })
      // A page opened while a mistake stands says so too.
      server.ws.on("connection", () => {
        if (failure) server.ws.send(failure)
      })
      await run()
    },

    // What was generated is data a page has already read, so it is not swapped in place: every
    // copy Vite holds is dropped, on the server too, and the page reloads once for all of them.
    hotUpdate: {
      order: "post",
      handler({ file, modules }) {
        if (!isGenerated(file)) return undefined
        for (const module of modules)
          this.environment.moduleGraph.invalidateModule(module as never)
        reload()
        return []
      },
    },
  }
}

/** Calls `then` once nothing has asked for it for a moment. */
function settled(then: () => void): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined
  return () => {
    clearTimeout(timer)
    timer = setTimeout(then, SETTLE)
  }
}
