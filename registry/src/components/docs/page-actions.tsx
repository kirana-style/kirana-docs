/**
 * What a reader can do with a page as Markdown: copy it, with one press; and from the menu beside,
 * read it raw or open it in an assistant with its address in the prompt. The Markdown is the
 * page's twin, which the engine writes; fetching it, the clipboard and what is said afterwards
 * are the behaviour package's. This file is the markup, the styles and the words.
 */
import type { ReactNode } from "react"
import { usePageMarkdown } from "@kirana-docs/react/page-markdown"
import { useDocs } from "@kirana-docs/react/provider"
import { props as styleProps } from "@kirana-style/core"
import type { Sx } from "@kirana-style/core"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { visuallyHidden } from "@/components/ui/visually-hidden.styles"
import { IconPlaceholder } from "@/lib/kirana/icons/icon-placeholder"

import { pageActions } from "./page-actions.styles"

/** An assistant a page opens in: its name, and the address a prompt is added to. */
export type Assistant = {
  name: string
  /** The address that starts a conversation, ending where the encoded prompt goes. */
  href: string
  /** Its logo, where the site has one; its first letter otherwise. */
  icon?: ReactNode
}

const ASSISTANTS: readonly Assistant[] = [
  { name: "ChatGPT", href: "https://chatgpt.com/?q=" },
  { name: "Claude", href: "https://claude.ai/new?q=" },
]

const WORDS = {
  copy: "Copy page",
  copyHint: "As Markdown, for a language model",
  view: "View as Markdown",
  viewHint: "The page as plain text",
  open: (assistant: string) => `Open in ${assistant}`,
  openHint: "Ask questions about this page",
  more: "More ways to use this page",
  copied: "Copied",
  failed: "The page could not be copied",
  prompt: (address: string, site: string) =>
    `Read ${address}, a page of the ${site} documentation, so I can ask you questions about it.`,
}

function Row({
  icon,
  title,
  hint,
}: {
  icon: ReactNode
  title: string
  hint: string
}) {
  return (
    <>
      <span sx={pageActions.tile} aria-hidden="true">
        {icon}
      </span>
      <span sx={pageActions.text}>
        <span sx={pageActions.title}>{title}</span>
        <span sx={pageActions.hint}>{hint}</span>
      </span>
    </>
  )
}

function CopyMark() {
  return (
    <IconPlaceholder
      lucide="CopyIcon"
      tabler="IconCopy"
      hugeicons="Copy01Icon"
      phosphor="CopyIcon"
      remixicon="RiFileCopyLine"
      aria-hidden="true"
      {...styleProps(pageActions.icon)}
    />
  )
}

export function PageActions({
  href,
  assistants = ASSISTANTS,
  words,
  sx,
}: {
  /** The page's address, as the navigation has it. */
  href: string
  /** The assistants the menu opens the page in; none for a menu without them. */
  assistants?: readonly Assistant[]
  /** The control's words, each in place of the default's. */
  words?: Partial<typeof WORDS>
  sx?: Sx
}) {
  const { site } = useDocs()
  const { path, url, copied, failed, copy } = usePageMarkdown(href)
  const said = { ...WORDS, ...words }
  const prompt = encodeURIComponent(said.prompt(url, site.name))

  return (
    <div sx={[pageActions.group, sx]}>
      <button type="button" sx={pageActions.button} onClick={() => void copy()}>
        {copied ? (
          <IconPlaceholder
            lucide="CheckIcon"
            tabler="IconCheck"
            hugeicons="Tick02Icon"
            phosphor="CheckIcon"
            remixicon="RiCheckLine"
            aria-hidden="true"
            {...styleProps(pageActions.icon)}
          />
        ) : failed ? (
          <IconPlaceholder
            lucide="XIcon"
            tabler="IconX"
            hugeicons="Cancel01Icon"
            phosphor="XIcon"
            remixicon="RiCloseLine"
            aria-hidden="true"
            {...styleProps(pageActions.icon)}
          />
        ) : (
          <CopyMark />
        )}
        {said.copy}
        {/* The icon says it to the eye, and the button keeps its words and its width. */}
        <span sx={visuallyHidden} aria-live="polite">
          {copied ? said.copied : failed ? said.failed : ""}
        </span>
      </button>
      <span sx={pageActions.divider} aria-hidden="true" />
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <button
              type="button"
              aria-label={said.more}
              title={said.more}
              sx={[pageActions.button, pageActions.more]}
            />
          }
        >
          <IconPlaceholder
            lucide="ChevronDownIcon"
            tabler="IconChevronDown"
            hugeicons="ArrowDown01Icon"
            phosphor="CaretDownIcon"
            remixicon="RiArrowDownSLine"
            aria-hidden="true"
            {...styleProps(pageActions.chevron)}
          />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" sx={pageActions.menu}>
          <DropdownMenuItem sx={pageActions.item} onClick={() => void copy()}>
            <Row icon={<CopyMark />} title={said.copy} hint={said.copyHint} />
          </DropdownMenuItem>
          <DropdownMenuItem
            sx={pageActions.item}
            render={<a href={path} target="_blank" rel="noreferrer" />}
          >
            <Row
              icon={
                <IconPlaceholder
                  lucide="FileTextIcon"
                  tabler="IconFileText"
                  hugeicons="File02Icon"
                  phosphor="FileTextIcon"
                  remixicon="RiFileTextLine"
                  aria-hidden="true"
                  {...styleProps(pageActions.icon)}
                />
              }
              title={said.view}
              hint={said.viewHint}
            />
          </DropdownMenuItem>
          {/* What the page is, then where to take it. */}
          {assistants.length > 0 ? <DropdownMenuSeparator /> : null}
          {assistants.map((assistant) => (
            <DropdownMenuItem
              key={assistant.name}
              sx={pageActions.item}
              render={
                <a
                  href={`${assistant.href}${prompt}`}
                  target="_blank"
                  rel="noreferrer"
                />
              }
            >
              <Row
                icon={assistant.icon ?? assistant.name.slice(0, 1)}
                title={said.open(assistant.name)}
                hint={said.openHint}
              />
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
