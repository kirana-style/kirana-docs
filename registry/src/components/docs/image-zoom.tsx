/**
 * A picture of the page's text that opens larger: as large as the window allows, and never past
 * its file's own size. For `DocsDocument`'s components, over the prose's `img`:
 * `{ ...proseComponents, ...imageZoomComponents }`.
 *
 * A picture already as large as its file does not open, nor does one inside a link. It is the
 * browser's own `<dialog>`, closed by Escape, by a press on the ground or by its button, and the
 * focus goes back to the picture: the same on every base, where Kirana UI's dialog is not, and
 * nothing to load for a page whose pictures no one opens.
 */
import type { ComponentProps } from "react"
import { createPortal } from "react-dom"
import { useImageZoom } from "@kirana-docs/react/image-zoom"
import { props as styleProps } from "@kirana-style/core"
import type { MarkdownComponents } from "@tanstack/markdown/react"

import { IconPlaceholder } from "@/lib/kirana/icons/icon-placeholder"

import { imageZoom } from "./image-zoom.styles"

/** The words, for a site in another language. */
const WORDS = {
  open: "Enlarge the picture",
  close: "Close",
}

export function ZoomImage({
  alt = "",
  words,
  ...props
}: Omit<ComponentProps<"img">, "ref" | "onClick"> & {
  /** Each in place of the default's; the picture's own text follows `open`. */
  words?: Partial<typeof WORDS>
}) {
  const zoom = useImageZoom()
  const said = { ...WORDS, ...words }
  return (
    <span sx={imageZoom.root}>
      <img
        {...props}
        ref={zoom.image}
        alt={alt}
        {...(zoom.zoomable ? { onClick: zoom.show, tabIndex: -1 } : {})}
        sx={[imageZoom.image, zoom.zoomable ? imageZoom.zoomable : null]}
      />
      {zoom.zoomable ? (
        // It covers the picture for the keyboard and a screen reader, and lets the pointer
        // through, so that a reader can still save the picture or copy it.
        <button
          type="button"
          aria-haspopup="dialog"
          aria-label={alt ? `${said.open}: ${alt}` : said.open}
          onClick={zoom.show}
          sx={imageZoom.trigger}
        />
      ) : null}
      {zoom.open
        ? // Out of the paragraph the picture is in, which cannot hold a dialog.
          createPortal(
            <dialog
              ref={zoom.dialog}
              aria-label={alt || said.open}
              onClose={zoom.onClose}
              onClick={zoom.onClick}
              sx={imageZoom.dialog}
            >
              <img src={props.src} alt={alt} sx={imageZoom.large} />
              {/* Any press but one on the picture closes the dialog. */}
              <button
                type="button"
                aria-label={said.close}
                title={said.close}
                sx={imageZoom.close}
              >
                <IconPlaceholder
                  lucide="XIcon"
                  tabler="IconX"
                  hugeicons="Cancel01Icon"
                  phosphor="XIcon"
                  remixicon="RiCloseLine"
                  aria-hidden="true"
                  {...styleProps(imageZoom.icon)}
                />
              </button>
            </dialog>,
            document.body
          )
        : null}
    </span>
  )
}

/** The picture's tag, for `DocsDocument` after the prose's. */
export const imageZoomComponents: MarkdownComponents = { img: ZoomImage }
