import { docs } from "@kirana-docs/core/vite"
import kirana from "@kirana-style/vite"
import { tanstackStart } from "@tanstack/react-start/plugin/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

import { docsConfig } from "./docs.config.ts"

export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [
    // Writes the pages from content/, now and whenever a file there changes.
    docs(docsConfig),
    // Ahead of the framework's plugins, so they read styles already compiled.
    kirana(),
    tanstackStart({
      router: { quoteStyle: "double", semicolons: false },
      // Every page a link leads to is written as an HTML file.
      prerender: { enabled: true, crawlLinks: true, failOnError: true },
    }),
    react(),
  ],
  build: {
    // The first browsers with `light-dark()`, which every colour is written in. Under an older
    // target the CSS minifier rewrites it, and the colours are lost.
    cssTarget: ["chrome123", "safari17.5", "firefox120"],
  },
})
