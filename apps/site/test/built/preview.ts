/**
 * The site as it is built, served once for every test here by `vp preview`: the Cloudflare
 * plugin's preview, in the runtime the Worker runs in. A test reads it at `inject("origin")`.
 */
import { spawn } from "node:child_process"
import { existsSync } from "node:fs"
import { createServer } from "node:net"
import { fileURLToPath } from "node:url"

import type { TestProject } from "vite-plus/test/node"

declare module "vite-plus/test" {
  interface ProvidedContext {
    origin: string
  }
}

const site = fileURLToPath(new URL("../..", import.meta.url))

/** A port nothing listens on: asked of the system, then given back. */
function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = createServer()
    probe.once("error", reject)
    probe.listen(0, "127.0.0.1", () => {
      const address = probe.address()
      probe.close(() =>
        typeof address === "object" && address
          ? resolve(address.port)
          : reject(new Error("no port"))
      )
    })
  })
}

export default async function preview(project: TestProject) {
  if (!existsSync(`${site}.cloudflare/output`))
    throw new Error("the site is not built: `vp run build` first")
  const port = await freePort()
  const origin = `http://127.0.0.1:${port}`
  // Without the test runner's mark: the site's configuration leaves its plugins out under it, and
  // the preview is the Cloudflare plugin's.
  const { VITEST: _, ...env } = process.env
  let log = ""
  // A group of its own, so the runtime it starts is stopped with it.
  const server = spawn(
    "vp",
    ["preview", "--host", "127.0.0.1", "--port", String(port), "--strictPort"],
    { cwd: site, env, detached: true, stdio: ["ignore", "pipe", "pipe"] }
  )
  server.stdout?.on("data", (chunk) => (log += String(chunk)))
  server.stderr?.on("data", (chunk) => (log += String(chunk)))
  const stop = () => {
    if (server.pid === undefined) return
    server.removeAllListeners("exit")
    try {
      process.kill(-server.pid)
    } catch {
      server.kill()
    }
  }
  const stopped = new Promise<never>((_resolve, reject) => {
    server.once("exit", (code) =>
      reject(new Error(`the preview stopped (${code}):\n${log}`))
    )
    server.once("error", reject)
  })
  const answers = async () => {
    for (;;) {
      const response = await fetch(origin).catch(() => undefined)
      if (response?.ok) return
      await new Promise((resolve) => setTimeout(resolve, 200))
    }
  }
  try {
    await Promise.race([answers(), stopped])
  } catch (error) {
    stop()
    throw error
  }
  project.provide("origin", origin)
  return stop
}
