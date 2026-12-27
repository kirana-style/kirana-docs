import kirana from "@kirana-style/vite"
import viteReact from "@vitejs/plugin-react"
import { defineConfig } from "vite-plus"
import { playwright } from "vite-plus/test/browser-playwright"

// The registry's sources are a Kirana UI project, and its items are tested in it as a site that
// installed them has them: compiled by Kirana, drawn in Chromium beside the design system's
// tokens and reset. Coverage is counted over the frame's own files, not the installed ones.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  // Ahead of React's plugin, so a module reaches it already compiled.
  plugins: [kirana(), viteReact()],
  test: {
    coverage: {
      enabled: true,
      include: ["src/components/docs/**"],
      // Two lengths and nothing to run: Kirana writes them into the styles that read them when
      // it compiles, so the page never loads the module. What they come to is measured (the
      // table of contents' place under the bar, test/docs-page.test.tsx).
      exclude: ["src/components/docs/chrome.ts"],
      thresholds: {
        statements: 100,
        branches: 100,
        functions: 100,
        lines: 100,
      },
    },
    projects: [
      {
        extends: true,
        // The packages the tests load in the browser, known before the first test asks for one.
        // Vite finds the rest when it starts from an empty cache, as CI does. With a cache from
        // before an import was added, it finds that package late, reloads the page, and the run
        // has no tests: add the package here, or run again.
        optimizeDeps: {
          include: [
            "vite-plus/test/browser",
            "react",
            "react/jsx-dev-runtime",
            "react-dom",
            "react-dom/client",
            "react-dom/server",
            "@kirana-ui/react/button",
            "@kirana-ui/react/collapsible",
            "@kirana-ui/react/command",
            "@kirana-ui/react/dialog",
            "@kirana-ui/react/menu",
            "@kirana-ui/react/select",
            "@kirana-ui/react/separator",
            "@kirana-ui/react/tabs",
            "@kirana-ui/react/tooltip",
            "@kirana-docs/core > @tanstack/highlight/themes/github-dark",
            "@kirana-docs/core > @tanstack/highlight/themes/github-light",
            "@tanstack/markdown/extensions/docs",
            "@tanstack/markdown/parser",
            "@tanstack/markdown/react",
            "lucide",
          ],
        },
        test: {
          name: "browser",
          include: ["test/*.test.tsx"],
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
        // What the registry's own files say of one another, read as plain data.
        test: {
          name: "files",
          include: ["test/*.test.ts"],
          environment: "node",
        },
      },
    ],
  },
})
