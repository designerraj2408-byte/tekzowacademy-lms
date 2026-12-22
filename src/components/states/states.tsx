import Link from "next/link";
import { Inbox, ShieldAlert, type LucideIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const ART = {
  courses: "/brand/illustrations/empty-courses.webp",
  live: "/brand/illustrations/empty-live-class.webp",
  generic: "/brand/illustrations/empty-generic.webp",
} as const;

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  className,
  art,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
  /** Optional illustration instead of the icon. */
  art?: "courses" | "live" | "generic";
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-dashed bg-card px-6 py-12 text-center",
        className,
      )}
    >
      {art ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={ART[art]} alt="" width={220} height={165} className="animate-in-up h-auto w-44 sm:w-52" />
      ) : (
        <span className="grid size-12 place-items-center rounded-2xl bg-accent text-brand-blue-deep ring-8 ring-accent/40">
          <Icon className="size-5" aria-hidden="true" />
        </span>
      )}
      <p className="mt-4 text-[0.9375rem] font-semibold text-foreground">{title}</p>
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
      <div className="grid gap-2">
        <div className="h-7 w-56 animate-pulse rounded-lg bg-muted" />
        <div className="h-4 w-80 max-w-full animate-pulse rounded bg-muted" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="surface h-[7.5rem] animate-pulse bg-muted/60" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="surface h-72 animate-pulse bg-muted/60 lg:col-span-2" />
        <div className="surface h-72 animate-pulse bg-muted/60" />
      </div>
    </div>
  );
}
