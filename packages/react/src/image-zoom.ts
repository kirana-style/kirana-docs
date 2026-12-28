import { useCallback, useEffect, useRef, useState } from "react"
import type { MouseEvent, RefCallback, RefObject } from "react"

/**
 * A picture that opens larger in a `<dialog>`. The browser's own dialog holds the focus, closes
 * on Escape and gives the focus back, on any base a site's components are built on.
 *
 * The frame puts `image` on the picture, and `dialog` on a `<dialog>` it draws while `open`, with
 * `onClose` and `onClick` on it. A picture is `zoomable` once the page knows that its file is
 * larger than it is drawn, and never inside a link or another control.
 *
 * `show` is a button's, for the keyboard and a screen reader, and the picture's own. A button
 * that covers the picture lets the pointer through (`pointer-events: none`), so a reader can
 * still save or copy it; the picture then takes `tabIndex={-1}`, so that a press on it focuses
 * it, and the focus has somewhere to go back to.
 */
export function useImageZoom(): {
  readonly image: RefObject<HTMLImageElement | null>
  readonly dialog: RefCallback<HTMLDialogElement>
  readonly zoomable: boolean
  readonly open: boolean
  readonly show: () => void
  readonly onClose: () => void
  /** Closes on a press anywhere but the picture: the ground, or a button to close it. */
  readonly onClick: (event: MouseEvent<HTMLDialogElement>) => void
} {
  const image = useRef<HTMLImageElement>(null)
  const [zoomable, setZoomable] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const picture = image.current
    if (!picture || picture.closest("a, button, summary")) return
    const measure = () =>
      setZoomable(picture.naturalWidth > picture.clientWidth + 1)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(picture)
    picture.addEventListener("load", measure)
    return () => {
      observer.disconnect()
      picture.removeEventListener("load", measure)
    }
  }, [])

  // The page behind does not scroll, and keeps the room of its scrollbar.
  useEffect(() => {
    if (!open) return
    const { style, clientWidth } = document.documentElement
    const { overflow, scrollbarGutter } = style
    if (window.innerWidth > clientWidth) style.scrollbarGutter = "stable"
    style.overflow = "hidden"
    return () => {
      style.overflow = overflow
      style.scrollbarGutter = scrollbarGutter
    }
  }, [open])

  return {
    image,
    dialog: useCallback((element) => element?.showModal(), []),
    zoomable,
    open,
    show: useCallback(() => setOpen(true), []),
    onClose: useCallback(() => setOpen(false), []),
    onClick: useCallback((event) => {
      if (!(event.target instanceof HTMLImageElement))
        event.currentTarget.close()
    }, []),
  }
}
