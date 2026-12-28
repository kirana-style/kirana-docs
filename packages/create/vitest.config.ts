import { defineConfig } from "vite-plus"

// `src/cli.ts` runs as a process of its own (test/cli.test.ts), whose lines are not counted here;
// what it does to a folder is in `src/create.ts`, and that is.
export default defineConfig({
  test: {
    coverage: {
      enabled: true,
      include: ["src/create.ts"],
      thresholds: {
        statements: 100,
        branches: 100,
        functions: 100,
        lines: 100,
      },
    },
  },
})
