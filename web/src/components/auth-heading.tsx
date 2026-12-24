export function AuthHeading({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex flex-col gap-2">
      <h1 className="font-display text-4xl font-extrabold tracking-tight text-balance">{title}</h1>
      <p className="leading-relaxed text-muted-foreground">{description}</p>
    </div>
  )
}
