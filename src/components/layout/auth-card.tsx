export function AuthCard({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <div>
      <h1 className="text-[1.75rem] leading-tight font-semibold text-foreground">{title}</h1>
      {description ? <p className="mt-2 text-sm text-muted-foreground">{description}</p> : null}
      <div className="mt-8">{children}</div>
    </div>
  );
}

export function FormSkeleton({ fields = 2 }: { fields?: number }) {
  return (
    <div className="grid gap-5" aria-hidden="true">
      {Array.from({ length: fields }, (_, i) => (
        <div key={i} className="grid gap-2">
          <div className="h-4 w-20 animate-pulse rounded bg-muted" />
          <div className="h-11 animate-pulse rounded-[10px] bg-muted" />
        </div>
      ))}
      <div className="h-11 animate-pulse rounded-[10px] bg-muted" />
    </div>
  );
}
