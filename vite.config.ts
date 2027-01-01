import { defineConfig } from "vite-plus"

/**
 * The sources a task reads, named rather than traced: tracing a task's file access makes starting
 * a native binary fail with EBUSY (the type checker under `vp check`), as Kirana's repository
 * found.
 */
const SOURCES = [
  "**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs,json,jsonc,md,css,yml,yaml,html}",
  "!**/node_modules/**",
  "!**/dist/**",
  "!**/.tanstack/**",
  "!**/.wrangler/**",
  "!**/.cloudflare/**",
  "!dist-packages/**",
  "!.agents/**",
  "!.claude/**",
  // What the site serves as it is, whatever its kind: the headers and the icons.
  "apps/site/public/**",
  // Written by the `registry` task, from the sources above.
  "!apps/site/public/r/**",
  "bun.lock",
]

// The workspace's own configuration: the tasks, the formatter and the linter. Each app keeps its
// plugins and its build in a vite.config.ts of its own (apps/site/vite.config.ts).
export default defineConfig({
  // The tasks: `vp run <name>`. `vp run prepush` is what the pre-push hook runs; CI runs the same.
  run: {
    tasks: {
      // Format, lint with the Kirana rules, and types. A warning fails it, as in CI.
      check: {
        command: "vp check --deny-warnings",
        cache: { input: SOURCES, output: [] },
      },
      // The registry `@kirana-docs`: registry/registry.json built by `kirana-style ui build` into
      // the documents the site serves at /r/{name}.json, each then checked against its schema
      // and its files' hashes by `ui validate`. A file that imports what no item provides, or a
      // package with no version, stops it with nothing written.
      registry: {
        command: "bun run --cwd registry build",
        cache: { input: SOURCES, output: ["apps/site/public/r/**"] },
      },
      // The site: the `docs` Worker and its static files, the Build Output that
      // `cf deploy --prebuilt` uploads, into apps/site/.cloudflare/output. A Kirana compiler
      // error fails it.
      build: {
        command: "bun run --cwd apps/site build",
        dependsOn: ["registry"],
        cache: {
          input: SOURCES,
          output: ["apps/site/.cloudflare/output/**", "apps/site/dist/**"],
        },
      },
      // What runs without a browser. The engine's tests, with its coverage floor
      // (packages/core/vitest.config.ts), and the site's addresses and headers held to each other.
      "test:core": {
        command: "bun run --cwd packages/core test",
        cache: { input: SOURCES, output: [] },
      },
      // The behaviour package in Chromium and on a server, every line of it covered
      // (packages/react/vitest.config.ts): its hooks read scroll positions, storage, cookies, the
      // clipboard and keys, and a docs site is rendered on a server first. It needs the browser
      // Playwright drives: `vp -C packages/react exec playwright install chromium`, once.
      "test:react": {
        command: "bun run --cwd packages/react test",
        cache: { input: SOURCES, output: [] },
      },
      // The registry's items where they are written, a Kirana UI project: compiled by Kirana and
      // drawn in Chromium, every line of the frame's own files covered
      // (registry/vite.config.ts). It needs the same browser as `test:react`.
      "test:registry": {
        command: "bun run --cwd registry test",
        cache: { input: SOURCES, output: [] },
      },
      // The scaffolder: what it does to a folder, every line covered, and the command as it is run
      // (packages/create). The site it starts is built by `pack`.
      "test:create": {
        command: "bun run --cwd packages/create test",
        cache: { input: SOURCES, output: [] },
      },
      "test:site": {
        command: "bun run --cwd apps/site test",
        cache: { input: SOURCES, output: [] },
      },
      test: {
        command: "echo Tests passed.",
        dependsOn: [
          "test:core",
          "test:react",
          "test:create",
          "test:registry",
          "test:site",
        ],
        cache: false,
      },
      // The site as it is built, served by `vp preview` in the Worker's runtime and read by
      // `fetch` and by Chromium (apps/site/test/built): the colour mode's cookie read on the
      // server and in the browser, which only an app TanStack Start has built can show. It needs
      // the same browser as `test:react`.
      "test:built": {
        command: "bun run --cwd apps/site test:built",
        dependsOn: ["build"],
        cache: { input: SOURCES, output: [] },
      },
      // The registry's items as a site gets them: a new Kirana UI project on each React base,
      // every item added from the built registry, then Kirana's check and the type checker
      // (scripts/installed.ts). Kirana UI's components differ from base to base, which only this
      // sees. It reads Kirana UI's registry and npm.
      "test:installed": {
        command: "bun scripts/installed.ts",
        dependsOn: ["registry"],
        cache: false,
      },
      // The same on the oldest Kirana release the items say they compile on (`kirana` in
      // registry/registry.json), which a site may still be on.
      "test:installed:oldest": {
        command: "bun scripts/installed.ts --oldest",
        dependsOn: ["registry"],
        cache: false,
      },
      // The packages as they would be published (dist-packages/), the scaffolder's with the frame
      // as the registry is built here, then used from an empty project: installed, every export
      // loaded, the generator run, the declarations type-checked, and a new site started and built.
      pack: {
        command: "bun scripts/pack.ts && bun scripts/consume.ts",
        dependsOn: ["registry"],
        cache: false,
      },
      // The release path, tried against a registry of its own: `scripts/publish.ts` with a
      // refused package, lost and half-stored uploads, a release continued, then installed.
      rehearse: {
        command: "bun scripts/rehearse.ts",
        dependsOn: ["pack"],
        cache: false,
      },
      // The whole gate: what is run before a change is handed over, and what CI runs. The
      // pre-push hook runs the quick part alone (.vite-hooks/pre-push): packing installs from
      // npm, and the rehearsal waits out a cache's age several times.
      prepush: {
        command: "echo All checks passed.",
        dependsOn: [
          "check",
          "test",
          "build",
          "test:built",
          "test:installed",
          "test:installed:oldest",
          "rehearse",
        ],
        cache: false,
      },
    },
  },
  staged: {
    "*": "vp check --fix",
  },
  fmt: {
    endOfLine: "lf",
    semi: false,
    singleQuote: false,
    tabWidth: 2,
    trailingComma: "es5",
    printWidth: 80,
    sortPackageJson: false,
    ignorePatterns: [
      "**/dist/**",
      "**/build/**",
      "**/coverage/**",
      "**/.output/**",
      "**/.nitro/**",
      "**/.tanstack/**",
      "**/.vinxi/**",
      "**/.wrangler/**",
      "**/.cloudflare/**",
      "dist-packages/**",
      "**/routeTree.gen.ts",
      // The registry as built: `ui build` writes it, and a file's hash is of what it wrote.
      "apps/site/public/r/**",
      "bun.lock",
      ".agents/**",
      ".claude/**",
      // Written by release-please, in its own hand.
      "CHANGELOG.md",
      ".release-please-manifest.json",
    ],
  },
  lint: {
    plugins: ["import", "typescript", "unicorn", "react", "oxc"],
    jsPlugins: [
      { name: "kirana", specifier: "@kirana-style/eslint-plugin" },
      { name: "vite-plus", specifier: "vite-plus/oxlint-plugin" },
    ],
    categories: {
      correctness: "error",
    },
    env: {
      builtin: true,
      es2020: true,
      browser: true,
    },
    ignorePatterns: [
      "**/dist/**",
      "**/build/**",
      "**/coverage/**",
      "**/.output/**",
      "**/.nitro/**",
      "**/.tanstack/**",
      "**/.vinxi/**",
      "**/.wrangler/**",
      "**/.cloudflare/**",
      "dist-packages/**",
      "**/routeTree.gen.ts",
      "**/vite.config.*.timestamp-*.*",
      // A site without its components, which packing adds: `vp run pack` type-checks and builds
      // the site it becomes.
      "packages/create/template/**",
    ],
    rules: {
      // Type-aware rules that only find deliberate patterns, turned off for the reasons the Kirana
      // repository gives: `String(value)` on bridged values and on `cx()`, which the compiler
      // replaces with a class string, and `useSyncExternalStore(store.subscribe, …)` members.
      "typescript/unbound-method": "off",
      "typescript/no-base-to-string": "off",
      "typescript/restrict-template-expressions": "off",
      "typescript/no-implied-eval": "off",
      "kirana/diagnostics": "error",
      "kirana/sx-last": "error",
      "kirana/no-conflicting-props": "error",
      "kirana/override-keeps-conditions": "error",
      "kirana/no-classname-on-sx": "error",
      "kirana/no-unused": "error",
      "for-direction": "error",
      "no-async-promise-executor": "error",
      "no-case-declarations": "error",
      "no-class-assign": "error",
      "no-compare-neg-zero": "error",
      "no-cond-assign": "error",
      "no-constant-binary-expression": "error",
      "no-constant-condition": "error",
      "no-control-regex": "error",
      "no-debugger": "error",
      "no-delete-var": "error",
      "no-dupe-else-if": "error",
      "no-duplicate-case": "error",
      "no-empty-character-class": "error",
      "no-empty-pattern": "error",
      "no-empty-static-block": "error",
      "no-ex-assign": "error",
      "no-extra-boolean-cast": "error",
      "no-fallthrough": "error",
      "no-global-assign": "error",
      "no-invalid-regexp": "error",
      "no-irregular-whitespace": "error",
      "no-loss-of-precision": "error",
      "no-misleading-character-class": "error",
      "no-nonoctal-decimal-escape": "error",
      "no-regex-spaces": "error",
      "no-self-assign": "error",
      "no-shadow": "error",
      "no-shadow-restricted-names": "error",
      "no-sparse-arrays": "error",
      "no-unsafe-finally": "error",
      "no-unsafe-optional-chaining": "error",
      "no-unused-labels": "error",
      "no-unused-private-class-members": "error",
      "no-useless-backreference": "error",
      "no-useless-catch": "error",
      "no-useless-escape": "error",
      "no-var": "error",
      "no-with": "error",
      "prefer-const": "error",
      "require-yield": "error",
      "use-isnan": "error",
      "valid-typeof": "error",
      "import/consistent-type-specifier-style": ["error", "prefer-top-level"],
      "import/first": "error",
      "import/newline-after-import": "error",
      "import/no-commonjs": "error",
      "import/no-duplicates": "error",
      "unicorn/prefer-node-protocol": "error",
      // Files are kebab-case. TanStack Router's route names (`__root`, `docs.$`) are its own syntax.
      "unicorn/filename-case": [
        "error",
        { case: "kebabCase", ignore: ["^(?:__root|.+\\.\\$)\\.tsx?$"] },
      ],
      "typescript/ban-ts-comment": [
        "error",
        {
          "ts-expect-error": false,
          "ts-ignore": "allow-with-description",
        },
      ],
      "typescript/consistent-type-imports": [
        "error",
        {
          prefer: "type-imports",
        },
      ],
      "typescript/method-signature-style": ["error", "property"],
      "typescript/no-duplicate-enum-values": "error",
      "typescript/no-extra-non-null-assertion": "error",
      "typescript/no-inferrable-types": [
        "error",
        {
          ignoreParameters: true,
        },
      ],
      "typescript/no-misused-new": "error",
      "typescript/no-namespace": "error",
      "typescript/no-non-null-asserted-optional-chain": "error",
      "typescript/no-unsafe-function-type": "error",
      "typescript/no-wrapper-object-types": "error",
      "typescript/prefer-as-const": "error",
      "typescript/prefer-for-of": "error",
      "typescript/triple-slash-reference": "error",
      "vite-plus/prefer-vite-plus-imports": "error",
    },
    overrides: [
      {
        // Kirana UI's components as `ui add` wrote them (registry/kirana-style.lock.json): kept as
        // their registry has them, so `ui update` finds them unchanged. Its Popover marks a prop
        // it drops with `void`.
        files: ["registry/src/components/ui/**"],
        rules: {
          "typescript/no-meaningless-void-operator": "off",
        },
      },
    ],
    options: {
      typeAware: true,
      typeCheck: true,
    },
  },
})
