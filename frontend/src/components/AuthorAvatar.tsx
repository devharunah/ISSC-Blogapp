import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { initials } from "@/lib/format"
import { cn } from "@/lib/utils"

/** Profile photo when there is one, otherwise the person's initials. */
export function AuthorAvatar({ name, src, className }: { name: string; src?: string | null; className?: string }) {
  return (
    <Avatar className={cn("size-8", className)}>
      {src && <AvatarImage src={src} alt={name} />}
      <AvatarFallback className="bg-highlight/15 text-xs font-semibold text-highlight">{initials(name)}</AvatarFallback>
    </Avatar>
  )
}
