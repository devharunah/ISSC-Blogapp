import { ArrowRightIcon, type LucideIcon } from "lucide-react"
import type { ButtonHTMLAttributes, ReactNode } from "react"
import { Link } from "react-router-dom"

import { cn } from "@/lib/utils"

type CtaSize = "md" | "lg"

interface CtaButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  children: ReactNode
  /** Render as a router link instead of a <button>. */
  to?: string
  /** Icon shown in the accent tile on the right. */
  icon?: LucideIcon
  size?: CtaSize
}

const sizes: Record<CtaSize, { root: string; tile: string }> = {
  md: { root: "h-10 gap-2.5 rounded-xl pl-4 pr-1 text-sm", tile: "size-8 rounded-lg" },
  lg: { root: "h-12 gap-3 rounded-2xl pl-5 pr-1.5 text-base", tile: "size-9 rounded-xl" },
}

/**
 * The app's main call-to-action: a dark, roomy button with the label on the
 * left and a bright accent tile holding an arrow on the right. Used once or
 * twice per screen for the action we most want people to take.
 */
export function CtaButton({ children, to, icon: Icon = ArrowRightIcon, size = "lg", className, ...props }: CtaButtonProps) {
  const classes = cn(
    "group/cta inline-flex shrink-0 items-center justify-between font-semibold whitespace-nowrap",
    "bg-primary text-primary-foreground shadow-sm transition-colors hover:bg-primary/90",
    "outline-none focus-visible:ring-3 focus-visible:ring-ring/60 disabled:pointer-events-none disabled:opacity-60",
    sizes[size].root,
    className,
  )
  const content = (
    <>
      <span>{children}</span>
      <span aria-hidden className={cn(
        "grid shrink-0 place-items-center bg-brand text-brand-foreground transition-transform",
        "group-hover/cta:translate-x-0.5 [&_svg]:size-4",
        sizes[size].tile,
      )}>
        <Icon strokeWidth={2.5} />
      </span>
    </>
  )

  if (to) return <Link to={to} className={classes}>{content}</Link>
  return <button type="button" className={classes} {...props}>{content}</button>
}
