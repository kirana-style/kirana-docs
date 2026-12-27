import * as React from "react"

import type { Sx } from "@/lib/kirana/sx"
import { kbd } from "./kbd.styles"

function Kbd({
  sx,
  ...props
}: Omit<React.ComponentProps<"kbd">, "className"> & { sx?: Sx | undefined }) {
  return <kbd data-slot="kbd" {...props} sx={[kbd.root, sx]} />
}

function KbdGroup({
  sx,
  ...props
}: Omit<React.ComponentProps<"kbd">, "className"> & { sx?: Sx | undefined }) {
  return <kbd data-slot="kbd-group" {...props} sx={[kbd.group, sx]} />
}

export { Kbd, KbdGroup }
