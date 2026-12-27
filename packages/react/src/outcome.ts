import { useCallback, useEffect, useRef, useState } from "react"

/**
 * What an action came to, said for a moment: `show(true)` makes `copied` true and `show(false)`
 * makes `failed` true, until `shownFor` milliseconds have passed or the next one is shown.
 */
export function useOutcome(shownFor: number): {
  copied: boolean
  failed: boolean
  show: (done: boolean) => void
} {
  const [outcome, setOutcome] = useState<"copied" | "failed">()
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const show = useCallback(
    (done: boolean) => {
      setOutcome(done ? "copied" : "failed")
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setOutcome(undefined), shownFor)
    },
    [shownFor]
  )
  return { copied: outcome === "copied", failed: outcome === "failed", show }
}
