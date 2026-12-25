/** What every request the Worker answers goes through (TanStack Start reads this file by its name). */
import { createMiddleware, createStart } from "@tanstack/react-start"

import { headersFor } from "@/headers.ts"

const headers = createMiddleware().server(async ({ next, request }) => {
  const result = await next()
  // A copy: the headers of a response from Cloudflare's cache cannot be changed.
  const response = new Response(result.response.body, result.response)
  for (const [name, value] of Object.entries(headersFor(request.url)))
    response.headers.set(name, value)
  return { ...result, response }
})

export const startInstance = createStart(() => ({
  requestMiddleware: [headers],
}))
