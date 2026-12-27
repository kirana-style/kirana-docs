import { cloudflare } from "@cloudflare/vite-plugin"
import kirana from "@kirana-style/vite"
import { tanstackStart } from "@tanstack/react-start/plugin/vite"
import viteReact from "@vitejs/plugin-react"
import { defineConfig, lazyPlugins } from "vite-plus"

// The site's own build. The workspace's tasks, formatter and linter are in the root
// vite.config.ts.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  // `lazyPlugins` keeps the plugins (and the native engine Kirana's plugin opens) out of a read
  // of this file that only wants its settings. Unit tests run none of them: they test plain
  // modules, and the Cloudflare plugin would turn the test run into a Worker.
  plugins: lazyPlugins(() =>
    process.env.VITEST
      ? []
      : [
          // First: it takes over the "ssr" environment before TanStack Start configures it, so
          // the server half runs in workerd, the runtime the `docs` Worker uses
          // (cloudflare.config.ts).
          cloudflare({ viteEnvironment: { name: "ssr" } }),
          // Ahead of the framework plugins, so modules reach them already compiled.
          kirana(),
          tanstackStart({
            router: { quoteStyle: "double", semicolons: false },
            // Every page is written as a file at build time, so a visit never waits for the
            // Worker. The Worker keeps only the answer for an address nothing lives at.
            prerender: { enabled: true, crawlLinks: true, failOnError: true },
          }),
          viteReact(),
        ]
  ),
  server: { port: 3005 },
  build: {
    cssMinify: true,
    minify: true,
    sourcemap: true,
    // Kirana's browser floor, the first versions with `light-dark()`. Below it, the CSS minifier
    // rewrites `light-dark()` into switches nothing sets, and colours vanish in production only.
    cssTarget: ["chrome123", "safari17.5", "firefox120"],
  },
  test: {
    projects: [
      // Plain modules: the site's addresses and headers held to each other.
      { extends: true, test: { name: "unit", include: ["test/*.test.ts"] } },
      // The site as it is built, served by `vp preview` and read by `fetch` and by Chromium
      // (test/built). It needs `vp run build` first, and the browser Playwright drives.
      {
        extends: true,
        test: {
          name: "built",
          include: ["test/built/*.test.ts"],
          // One preview for every file (test/built/preview.ts).
          globalSetup: ["test/built/preview.ts"],
          testTimeout: 30_000,
        },
      },
    ],
  },
})
