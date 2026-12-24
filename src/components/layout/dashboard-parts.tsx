import Link from "next/link";
import { CheckCircle2, ChevronRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type Crumb = { label: string; href?: string };

/** Page title row: optional breadcrumbs, description and right-aligned actions. */
export function PageHeader({
  title,
  description,
  actions,
  breadcrumbs,
  className,
}: {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  breadcrumbs?: Crumb[];
  className?: string;
}) {
  return (
    <div className={cn("mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0">
        {breadcrumbs?.length ? <Breadcrumbs items={breadcrumbs} className="mb-2" /> : null}
        <h1 className="text-2xl font-semibold text-foreground sm:text-[1.625rem]">{title}</h1>
        {description ? <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function Breadcrumbs({ items, className }: { items: Crumb[]; className?: string }) {
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className="flex flex-wrap items-center gap-1 text-xs font-medium text-muted-foreground">
        {items.map((c, i) => (
          <li key={`${c.label}-${i}`} className="flex items-center gap-1">
            {i > 0 ? <ChevronRight className="size-3.5 opacity-60" aria-hidden="true" /> : null}
            {c.href && i < items.length - 1 ? (
              <Link href={c.href} className="rounded hover:text-foreground">{c.label}</Link>
            ) : (
              <span aria-current={i === items.length - 1 ? "page" : undefined} className={i === items.length - 1 ? "text-foreground" : undefined}>
                {c.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/**
 * Full-bleed light-blue page banner used across the student portal: it sits
 * directly under the top bar with a breadcrumb, two-tone title, artwork and an
 * optional white card on the right. Stat cards passed as `stats` overlap its
 * bottom edge.
 */
export function PageBanner({
  title,
  accent,
  description,
  crumb,
  art,
  artKind = "photo",
  actions,
  aside,
  stats,
}: {
  title: string;
  /** Last part of the title, shown in bright blue. */
  accent?: string;
  description?: React.ReactNode;
  /** Current page in the breadcrumb (after "Dashboard"). */
  crumb?: string;
  /** Transparent artwork. "photo" stands on the bottom edge, "object" floats. */
  art?: string;
  artKind?: "photo" | "object";
  actions?: React.ReactNode;
  /** Small card or list to the right of the artwork, on wide screens. */
  aside?: React.ReactNode;
  stats?: React.ReactNode;
}) {
  return (
    <div className="mb-7">
      <section className={cn("relative isolate -mx-4 -mt-5 overflow-hidden bg-gradient-to-r from-[#eef6ff] via-[#e0efff] to-[#c9e2ff] sm:-mx-6 lg:-mx-8 lg:-mt-6", stats && "pb-12")}>
        <BannerShapes />
        <div className="relative flex min-h-52 items-center lg:min-h-64">
          <div className="animate-in-up max-w-2xl px-4 py-8 sm:max-w-[56%] sm:px-6 lg:px-8 xl:max-w-[46%]">
            {crumb ? <Breadcrumbs items={[{ label: "Dashboard", href: "/student/dashboard" }, { label: crumb }]} className="mb-3" /> : null}
            <h1 className="text-[1.875rem] leading-[1.12] font-bold tracking-tight text-brand-navy-deep sm:text-[2.5rem]">
              {title}
              {accent ? <> <span className="text-brand-blue">{accent}</span></> : null}
            </h1>
            {description ? <p className="mt-3 max-w-md text-sm leading-relaxed text-[#41507a] sm:text-[0.9375rem]">{description}</p> : null}
            {actions ? <div className="mt-5 flex flex-wrap gap-3">{actions}</div> : null}
          </div>
          {art ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={art}
              alt=""
              className={cn(
                "absolute -z-[5] hidden w-auto object-contain sm:block",
                aside ? "right-[4%] max-w-[38%] xl:right-[27%] xl:max-w-[30%]" : "right-[7%] max-w-[40%]",
                artKind === "photo" ? cn("bottom-0 h-[94%] object-bottom", stats && "-bottom-12 h-[112%]") : "animate-float top-[10%] h-[84%]",
              )}
            />
          ) : null}
          {aside ? <div className="absolute top-1/2 right-8 hidden w-[17rem] -translate-y-1/2 xl:block">{aside}</div> : null}
        </div>
      </section>
      {stats ? <div className="stagger relative z-10 -mt-12 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">{stats}</div> : null}
    </div>
  );
}

/** Angled blue shapes behind banner artwork. */
export function BannerShapes() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 -z-10 hidden w-[56%] overflow-hidden sm:block">
      <div className="absolute inset-y-0 right-[20%] w-[30%] -skew-x-[18deg] rounded-[2rem] bg-gradient-to-b from-[#0090ff] to-[#0a5cf5]" />
      <div className="absolute inset-y-0 right-[52%] w-[13%] -skew-x-[18deg] rounded-[2rem] bg-[#8cc5ff]/55" />
      <div className="absolute top-0 right-[68%] h-[58%] w-[5%] -skew-x-[18deg] rounded-2xl bg-white/70" />
      <div className="absolute inset-y-0 right-[-12%] w-[22%] -skew-x-[18deg] rounded-[2rem] bg-brand-navy-deep" />
    </div>
  );
}

/** White card with ticked points, for a banner's `aside`. */
export function BannerPoints({ items }: { items: string[] }) {
  return (
    <ul className="grid gap-3 rounded-2xl bg-white/95 p-5 shadow-elevated">
      {items.map((t) => (
        <li key={t} className="flex items-center gap-2.5 text-sm font-medium text-brand-navy-deep">
          <CheckCircle2 className="size-5 shrink-0 fill-brand-blue text-white" aria-hidden="true" />
          {t}
        </li>
      ))}
    </ul>
  );
}

/** Rounded filter links; the active one is navy. */
export function FilterPills({ items, label }: { items: { label: string; href: string; active: boolean; count?: number }[]; label: string }) {
  return (
    <nav aria-label={label} className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
      {items.map((i) => (
        <Link
          key={i.label}
          href={i.href as never}
          scroll={false}
          aria-current={i.active ? "true" : undefined}
          className={cn(
            "inline-flex h-10 shrink-0 items-center rounded-full border px-4 text-sm font-medium transition-colors focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none",
            i.active ? "border-brand-navy-deep bg-brand-navy-deep text-white" : "bg-card text-[#41507a] hover:border-brand-blue hover:text-brand-blue",
          )}
        >
          {i.label}{i.count === undefined ? null : ` (${i.count})`}
        </Link>
      ))}
    </nav>
  );
}

/** Light-blue banner with artwork that closes a portal page. */
export function PromoBanner({ title, text, action, art = "/brand/art/cap-books.webp" }: { title: string; text: string; action?: React.ReactNode; art?: string }) {
  return (
    <section className="relative isolate mt-8 flex flex-col gap-4 overflow-hidden rounded-2xl border border-[#d3e6fd] bg-gradient-to-r from-[#e3f0ff] via-[#eef6ff] to-[#d3e8ff] px-6 py-6 sm:flex-row sm:items-center sm:justify-between sm:pr-10 sm:pl-52">
      <div aria-hidden="true" className="absolute inset-y-0 right-[-3%] -z-10 w-1/4 -skew-x-[18deg] bg-[#0a6cff]/10" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={art} alt="" className="absolute bottom-0 left-4 hidden h-[96%] w-44 object-contain object-bottom sm:block" />
      <div>
        <p className="text-lg font-bold text-brand-navy-deep sm:text-xl">{title}</p>
        <p className="mt-1 max-w-xl text-sm text-[#41507a]">{text}</p>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </section>
  );
}

export type Tone = "blue" | "green" | "purple" | "amber" | "cyan" | "rose";

const TONE: Record<Tone, { chip: string }> = {
  blue: { chip: "bg-[#e0edff] text-[#0a5fe6]" },
  green: { chip: "bg-[#e3f6ee] text-[#12805c]" },
  purple: { chip: "bg-[#efeafd] text-[#6d4ed8]" },
  amber: { chip: "bg-[#fdf3e0] text-[#c27a06]" },
  cyan: { chip: "bg-[#e2f7fe] text-[#0a8fbf]" },
  rose: { chip: "bg-[#fdeaec] text-[#c4314b]" },
};

/**
 * Metric card with a coloured icon. Pass `value={null}` when the metric
 * isn't available yet so the UI never shows invented numbers.
 */
export function StatCard({
  label,
  value,
  icon: Icon,
  note,
  href,
  tone = "blue",
}: {
  label: string;
  value: string | number | null;
  icon: LucideIcon;
  note?: string;
  href?: string;
  tone?: Tone;
}) {
  const t = TONE[tone];
  const body = (
    <>
      <div className="relative flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-4">
        <span className={cn("grid size-11 shrink-0 sm:size-12 place-items-center rounded-full transition-transform duration-300 group-hover/stat:scale-110 group-hover/stat:-rotate-6", t.chip)}>
          <Icon className="size-6" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-[1.625rem] leading-none font-bold text-brand-navy-deep tabular-nums">
            {value ?? <span className="text-muted-foreground" aria-label="Not available yet">—</span>}
          </p>
          <p className="mt-1.5 text-[0.8125rem] leading-snug font-medium text-muted-foreground sm:truncate">{label}</p>
        </div>
      </div>
      {note ? <p className="relative mt-3 truncate text-xs text-muted-foreground">{note}</p> : null}
    </>
  );
  const cls = "group/stat surface relative block overflow-hidden p-4 sm:p-5";
  return href ? (
    <Link href={href as never} className={cn(cls, "hover-lift focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/**
 * Big gradient welcome banner. `image` is optional: when a photo exists it
 * sits on the right; otherwise a decorative illustration fills the space.
 */
export function HeroBanner({
  eyebrow,
  title,
  description,
  actions,
  image,
  imageAlt = "",
  aside,
  photo,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  image?: string;
  imageAlt?: string;
  aside?: React.ReactNode;
  /** Full-bleed banner photo (subject on the right, light space on the left). */
  photo?: string;
}) {
  if (photo) {
    return (
      <section className="animate-in-up relative isolate overflow-hidden rounded-2xl border border-[#d3e6fd] bg-[#eaf4ff] shadow-card">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo} alt="" className="absolute inset-0 -z-10 size-full object-cover object-[78%_center] transition-transform duration-[1.2s] ease-out hover:scale-[1.02]" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#eaf4ff] via-[#eaf4ff]/85 to-transparent sm:via-[#eaf4ff]/40 lg:from-[#eaf4ff]/90 lg:via-transparent" aria-hidden="true" />
        <div className="max-w-xl p-6 sm:p-8 lg:min-h-64 lg:p-10">
          {eyebrow ? <p className="text-sm font-medium text-brand-blue-deep">{eyebrow}</p> : null}
          <h1 className="mt-1 text-[1.75rem] leading-tight font-bold text-brand-navy sm:text-[2.125rem]">{title}</h1>
          {description ? <p className="mt-2 max-w-md text-[0.9375rem] text-[#41507a]">{description}</p> : null}
          {actions ? <div className="mt-6 flex flex-wrap gap-3">{actions}</div> : null}
        </div>
      </section>
    );
  }
  return (
    <section className="animate-in-up relative isolate overflow-hidden rounded-2xl border border-[#d3e6fd] bg-gradient-to-r from-[#dcecff] via-[#eaf4ff] to-[#f7fbff] shadow-card">
      {/* Diagonal brand stripes */}
      <div className="pointer-events-none absolute inset-y-0 right-0 -z-10 hidden w-[52%] sm:block" aria-hidden="true">
        <div className="absolute inset-y-0 left-[10%] w-24 -skew-x-[22deg] bg-brand-blue/25" />
        <div className="absolute inset-y-0 left-[20%] right-[-20%] -skew-x-[22deg] bg-gradient-to-br from-brand-navy to-[#0a3fb0]" />
        <div className="absolute -right-10 -bottom-16 size-64 rounded-full bg-brand-cyan/25 blur-3xl" />
      </div>
      <div className="grid items-center gap-6 p-6 sm:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] sm:p-8 lg:p-10">
        <div className="relative z-10">
          {eyebrow ? <p className="text-sm font-medium text-brand-blue-deep">{eyebrow}</p> : null}
          <h1 className="mt-1 text-[1.75rem] leading-tight font-bold text-brand-navy sm:text-[2.125rem]">{title}</h1>
          {description ? <p className="mt-2 max-w-xl text-[0.9375rem] text-[#41507a]">{description}</p> : null}
          {actions ? <div className="mt-6 flex flex-wrap gap-3">{actions}</div> : null}
        </div>
        <div className="relative hidden h-full min-h-44 sm:block">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt={imageAlt} className="animate-in-fade absolute right-0 bottom-[-2.5rem] h-[calc(100%+3rem)] max-h-72 w-auto object-contain lg:bottom-[-2.5rem]" />
          ) : (
            aside ?? null
          )}
        </div>
      </div>
    </section>
  );
}

/** Titled panel for dashboard sections. */
export function Panel({
  title,
  description,
  action,
  children,
  className,
  bodyClassName,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("surface flex flex-col", className)}>
      <div className="flex items-start justify-between gap-3 px-5 pt-5">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2.5 text-lg font-bold text-brand-navy-deep">
            {title}
          </h2>
          {description ? <p className="mt-0.5 text-xs text-muted-foreground">{description}</p> : null}
        </div>
        {action ? <div className="shrink-0 text-sm">{action}</div> : null}
      </div>
      <div className={cn("flex-1 p-5 pt-4", bodyClassName)}>{children}</div>
    </section>
  );
}

/** Small "View all" style link used in panel headers. */
export function PanelLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href as never} className="inline-flex items-center gap-0.5 text-sm font-medium text-brand-blue-deep hover:text-brand-navy">
      {children}
      <ChevronRight className="size-4" aria-hidden="true" />
    </Link>
  );
}
