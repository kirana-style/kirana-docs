/** Writes the content once, without Vite: `npm run generate`. */
import { generate } from "@kirana-docs/core/generate"

import { docsConfig } from "../docs.config.ts"

await generate(docsConfig)
