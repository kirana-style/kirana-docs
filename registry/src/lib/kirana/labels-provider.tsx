"use client"

import { createContext, use, useMemo } from "react"
import type { ReactNode } from "react"

import { LABELS, withLabels } from "./labels"
import type { LabelOverrides, Labels } from "./labels"

const LabelsContext = createContext<Labels>(LABELS)

function LabelsProvider({
  labels,
  children,
}: {
  labels: LabelOverrides
  children?: ReactNode | undefined
}) {
  const outer = use(LabelsContext)
  const value = useMemo(() => withLabels(outer, labels), [outer, labels])
  return <LabelsContext value={value}>{children}</LabelsContext>
}

function useLabels<Component extends keyof Labels>(
  component: Component
): Labels[Component] {
  return use(LabelsContext)[component]
}

export { LabelsProvider, useLabels }
export type { LabelOverrides, Labels }
