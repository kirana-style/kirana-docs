import { playwright } from "vite-plus/test/browser-playwright"
import { defineConfig } from "vite-plus"

// Every test runs in Chromium: the hooks read scroll positions, storage, the clipboard and keys,
// which an emulated DOM answers differently or not at all.
export default defineConfig({
  // Known before the first test asks for it: a dependency found late reloads the page.
  optimizeDeps: {
    include: [
      "vite-plus/test/browser",
      "react",
      "react/jsx-dev-runtime",
      "react-dom/client",
      "react-dom/server",
      "@kirana-ui/react/command",
    ],
  },
  test: {
    include: ["test/**/*.test.{ts,tsx}"],
    browser: {
      enabled: true,
      headless: true,
      screenshotFailures: false,
      // Headless Chromium can stop drawing frames without these, and a scroll then never lands.
      provider: playwright({
        launchOptions: {
          args: ["--disable-gpu", "--disable-software-rasterizer"],
        },
      }),
      instances: [{ browser: "chromium" }],
    },
    coverage: {
      enabled: true,
      include: ["src/**"],
      thresholds: {
        statements: 100,
        branches: 100,
        functions: 100,
        lines: 100,
      },
    },
  },
})
