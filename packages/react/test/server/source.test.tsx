/**
 * The day a page last changed on a server, wherever it runs: the words the browser writes over
 * them are the same (test/source.test.tsx).
 */
import { afterEach, expect, it, vi } from "vite-plus/test"

import { dayText } from "../../src/source.ts"

afterEach(() => {
  vi.unstubAllEnvs()
})

it.each(["Pacific/Kiritimati", "Pacific/Pago_Pago"])(
  "says the same day on a server in %s",
  (zone) => {
    vi.stubEnv("TZ", zone)
    expect(new Date("2026-12-28").getTimezoneOffset()).not.toBe(0)
    expect(dayText("2026-12-28")).toBe("December 28, 2026")
    expect(dayText("2026-12-28", "id")).toBe("28 Desember 2026")
  }
)
