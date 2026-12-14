import Link from "next/link";
import { Inbox, ShieldAlert, type LucideIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-dashed bg-white px-6 py-10 text-center",
        className,
      )}
    >
      <span className="grid size-11 place-items-center rounded-full bg-accent text-brand-blue-deep">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <p className="mt-3 text-sm font-semibold">{title}</p>
      {description ? <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function PermissionDenied({
  reason = "forbidden",
  homeHref,
}: {
  reason?: "forbidden" | "deactivated";
  homeHref?: string | null;
}) {
  const deactivated = reason === "deactivated";
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-destructive/10 text-destructive">
        <ShieldAlert className="size-6" aria-hidden="true" />
      </span>
      <h1 className="mt-4 text-xl font-semibold">
        {deactivated ? "Your account is deactivated" : "You don't have access to this area"}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {deactivated
          ? "Please contact Tekzow Academy support if you think this is a mistake."
          : "Your account doesn't have the role needed for this page. If you need access, ask an administrator."}
      </p>
      {homeHref && !deactivated ? (
        <Link href={homeHref} className={cn(buttonVariants(), "mt-6")}>
          Go to my dashboard
        </Link>
      ) : null}
    </div>
  );
}

export function PageLoading({ label = "Loading…" }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="grid gap-6">
      <span className="sr-only">{label}</span>
      <div className="h-8 w-64 animate-pulse rounded-lg bg-muted" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-28 animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
      <div className="h-64 animate-pulse rounded-xl bg-muted" />
    </div>
  );
}
