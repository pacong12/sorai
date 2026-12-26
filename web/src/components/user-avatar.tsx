import { cn } from "cn"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useAvatar } from "@/lib/avatar"

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("")

/** Decorative: the name is always written next to it. */
export function UserAvatar({ user, className }: { user: { id: string; name: string }; className?: string }) {
  const picture = useAvatar(user.id)
  return (
    <Avatar aria-hidden="true" className={cn("rounded-lg after:rounded-lg", className)}>
      <AvatarImage src={picture} alt="" className="rounded-lg" />
      <AvatarFallback className="rounded-lg">{initials(user.name)}</AvatarFallback>
    </Avatar>
  )
}
