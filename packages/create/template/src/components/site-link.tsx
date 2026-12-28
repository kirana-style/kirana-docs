import type { LinkComponent } from "@kirana-docs/react/provider"
import { props as styleProps } from "@kirana-style/core"
import { Link } from "@tanstack/react-router"

/**
 * A link to anywhere: a page of this site is opened by the router, without a page load; a file
 * (`/llms.txt`), a heading (`#setup`) or another site is an ordinary link.
 */
export const SiteLink: LinkComponent = ({
  href,
  sx,
  className,
  children,
  ...rest
}) => {
  const styled = styleProps(sx, className)
  const [path = "", hash] = href.split("#", 2)
  if (!path.startsWith("/") || /\.\w+$/.test(path))
    return (
      <a {...rest} {...styled} href={href}>
        {children}
      </a>
    )
  // One route draws every page of the docs, and takes what follows `/docs/` as its parameter.
  const page = /^\/docs(?:\/(.*))?$/.exec(path)
  return page ? (
    <Link
      {...rest}
      {...styled}
      to="/docs/$"
      params={{ _splat: page[1] ?? "" }}
      hash={hash}
      activeOptions={{ exact: true }}
    >
      {children}
    </Link>
  ) : (
    <Link
      {...rest}
      {...styled}
      to={path}
      hash={hash}
      activeOptions={{ exact: true }}
    >
      {children}
    </Link>
  )
}
