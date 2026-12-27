import * as React from "react"
import { Input as InputPrimitive } from "@kirana-ui/react/input"
import { props as styleProps } from "@kirana-style/core"

import type { Sx } from "@/lib/kirana/sx"
import { input } from "./input.styles"

function Input({
  sx,
  type,
  ...props
}: Omit<React.ComponentProps<"input">, "className"> & { sx?: Sx | undefined }) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      {...props}
      {...styleProps(input, sx)}
    />
  )
}

export { Input }
