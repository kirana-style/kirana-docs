import { defineConfig } from "vite-plus"
import { playwright } from "vite-plus/test/browser-playwright"

// Two places the package runs in, and a project for each. In Chromium: the hooks read scroll
// positions, storage, cookies, the clipboard and keys, which an emulated DOM answers differently
// or not at all. In Node, with no page at all: a docs site is rendered on a server first, so
// everything here has to render there (test/server). Coverage is counted over both.
export default defineConfig({
  test: {
    coverage: {
      enabled: true,
      include: ["src/**"],
      // TanStack Start's entry is one function its compiler splits into a server half and a
      // browser half. Neither project here is built by that compiler, so neither can run it as
      // an app does: the product's site tests it as built (apps/site/test/built).
      exclude: ["src/tanstack-start.ts"],
      thresholds: {
        statements: 100,
        branches: 100,
        functions: 100,
        lines: 100,
      },
    },
    projects: [
      {
        // The packages the tests load in the browser, known before the first test asks for one.
        // Vite finds the rest when it starts from an empty cache, as CI does. With a cache from
        // before an import was added, it finds that package late, reloads the page, and the run
        // has no tests: add the package here, or run again.
        optimizeDeps: {
          include: [
            "vite-plus/test/browser",
            "react",
            "react/jsx-dev-runtime",
            "react-dom/client",
            "react-dom/server",
            "@kirana-ui/react/command",
            "@tanstack/markdown/extensions/docs",
            "@tanstack/markdown/parser",
            "@tanstack/markdown/react",
          ],
        },
        test: {
          name: "browser",
          include: ["test/*.test.{ts,tsx}"],
          browser: {
            enabled: true,
            headless: true,
            screenshotFailures: false,
            // Headless Chromium can stop drawing frames without these, and a scroll then never
            // lands.
            provider: playwright({
              launchOptions: {
                args: ["--disable-gpu", "--disable-software-rasterizer"],
              },
            }),
            instances: [{ browser: "chromium" }],
          },
        },
      },
      {
        test: {
          name: "server",
          include: ["test/server/*.test.{ts,tsx}"],
          environment: "node",
        },
      },
    ],
  },
})
