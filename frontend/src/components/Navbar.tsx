import { FeatherIcon, LogOutIcon, MenuIcon, PenSquareIcon, UserIcon } from "lucide-react"
import { useState } from "react"
import { Link, NavLink, useNavigate } from "react-router-dom"
import { toast } from "sonner"

import { AuthorAvatar } from "@/components/AuthorAvatar"
import { CtaButton } from "@/components/CtaButton"
import { ThemeToggle } from "@/components/ThemeToggle"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { useAuth } from "@/context/auth-context"
import { cn } from "@/lib/utils"

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  cn("rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-muted",
    isActive ? "text-foreground" : "text-muted-foreground")

export function Navbar() {
  const { user, isAuthenticated, logout } = useAuth()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleLogout = async () => {
    await logout()
    toast.success("You've been logged out.")
    navigate("/")
  }

  const links = (
    <>
      <NavLink to="/" end className={navLinkClass} onClick={() => setMobileOpen(false)}>Explore</NavLink>
      {isAuthenticated && (
        <NavLink to="/my-posts" className={navLinkClass} onClick={() => setMobileOpen(false)}>My posts</NavLink>
      )}
    </>
  )

  // On phones, "Log in" moves into the slide-out menu to save header space.
  const mobileOnlyLinks = !isAuthenticated && (
    <NavLink to="/login" className={navLinkClass} onClick={() => setMobileOpen(false)}>Log in</NavLink>
  )

  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-1 px-4 sm:gap-2 sm:px-6">
        {/* Mobile menu */}
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu">
              <MenuIcon />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-64">
            <SheetHeader><SheetTitle>Menu</SheetTitle></SheetHeader>
            <nav className="flex flex-col gap-1 px-4">{links}{mobileOnlyLinks}</nav>
          </SheetContent>
        </Sheet>

        <Link to="/" className="flex items-center gap-2 font-heading text-lg font-extrabold tracking-tight">
          <span className="grid size-8 place-items-center rounded-lg bg-brand text-brand-foreground">
            <FeatherIcon className="size-4" />
          </span>
          <span>Quill</span>
        </Link>
        <nav className="ml-4 hidden items-center gap-1 md:flex">{links}</nav>

        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <ThemeToggle />
          {isAuthenticated && user ? (
            <>
              <CtaButton to="/posts/new" icon={PenSquareIcon} size="md" className="hidden sm:inline-flex">Write</CtaButton>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="rounded-full" aria-label="Account menu">
                    <AuthorAvatar name={user.full_name} src={user.avatar} className="size-9" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    <div className="font-medium">{user.full_name}</div>
                    <div className="text-xs font-normal text-muted-foreground">@{user.username}</div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => navigate("/posts/new")} className="sm:hidden">
                    <PenSquareIcon /> Write a post
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => navigate("/profile")}>
                    <UserIcon /> My profile
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={handleLogout}>
                    <LogOutIcon /> Log out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex"><Link to="/login">Log in</Link></Button>
              <Button asChild><Link to="/register">Sign up</Link></Button>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
