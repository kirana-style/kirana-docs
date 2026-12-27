import type { Sx } from "@kirana-style/core"
import type {} from "@kirana-style/core/react"

export type { Sx }

/** A component's props with `sx` in place of `className`. */
export type WithSx<P> = Omit<P, "className"> & { sx?: Sx | undefined }
