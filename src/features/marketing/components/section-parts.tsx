import Image from "next/image";
import Link from "next/link";
import { ArrowRight, type LucideIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function Container({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("mx-auto max-w-7xl px-4 sm:px-6 lg:px-8", className)}>{children}</div>;
}

/** Eyebrow + two-tone heading, with an optional link on the right. */
export function SectionTitle({
  id,
  eyebrow,
  title,
  accent,
  description,
  align = "left",
  link,
}: {
  id?: string;
  eyebrow?: string;
  title: React.ReactNode;
  accent?: React.ReactNode;
  description?: string;
  align?: "left" | "center";
  link?: { href: string; label: string };
}) {
  return (
    <div className={cn("flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", align === "center" && "sm:justify-center")}>
      <div className={cn("max-w-2xl", align === "center" && "mx-auto text-center")}>
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h2 id={id} className={cn("text-[1.625rem] leading-tight font-bold text-brand-navy-deep sm:text-[2rem]", eyebrow && "mt-2")}>
          {title}
          {accent ? <> <span className="text-brand-blue">{accent}</span></> : null}
        </h2>
        {description ? <p className="mt-2.5 text-[0.9375rem] leading-relaxed text-muted-foreground">{description}</p> : null}
      </div>
      {link ? (
        <Link href={link.href as never} className={cn(buttonVariants({ variant: "outline" }), "self-start rounded-full sm:self-auto")}>
          {link.label} <ArrowRight aria-hidden="true" />
        </Link>
      ) : null}
    </div>
  );
}

/** Round blue arrow in the corner of a clickable card (parent needs `group`). */
export function ArrowDot({ className }: { className?: string }) {
  return (
    <span className={cn("grid size-9 shrink-0 place-items-center rounded-full bg-accent text-brand-blue transition-colors group-hover:bg-brand-blue group-hover:text-white", className)} aria-hidden="true">
      <ArrowRight className="size-4" />
    </span>
  );
}

/** Centred icon tile used in feature rows. */
export function FeatureTile({ icon: Icon, title, body }: { icon: LucideIcon; title: string; body: string }) {
  return (
    <li className="surface hover-lift flex flex-col items-center px-5 py-7 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-accent text-brand-blue"><Icon className="size-7" strokeWidth={1.75} aria-hidden="true" /></span>
      <p className="mt-4 font-semibold text-brand-navy-deep">{title}</p>
      <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-muted-foreground">{body}</p>
    </li>
  );
}

/** Icon + title + text in one row, for strips under a hero. */
export function FeatureStrip({ items, className }: { items: { icon: LucideIcon; title: string; body: string }[]; className?: string }) {
  return (
    <ul className={cn("surface grid gap-x-6 gap-y-5 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-4", className)}>
      {items.map((f) => (
        <li key={f.title} className="flex items-center gap-3.5">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-accent text-brand-blue"><f.icon className="size-6" strokeWidth={1.75} aria-hidden="true" /></span>
          <div>
            <p className="text-sm font-semibold text-brand-navy-deep">{f.title}</p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{f.body}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Bright gradient call-to-action with the 3D cap artwork. */
export function CtaBanner({
  title,
  description,
  primary,
  secondary,
  className,
}: {
  title: string;
  description: string;
  primary: { href: string; label: string };
  secondary?: { href: string; label: string };
  className?: string;
}) {
  return (
    <section className={cn("px-4 pb-16 sm:px-6 lg:px-8", className)}>
      <div className="bg-brand-gradient relative isolate mx-auto max-w-7xl overflow-hidden rounded-3xl px-6 py-9 text-white sm:px-10 md:pl-72">
        <div aria-hidden="true" className="absolute inset-y-0 right-0 -z-10 w-1/3 -skew-x-[18deg] bg-white/10" />
        <div aria-hidden="true" className="absolute inset-y-0 right-[-10%] -z-10 w-1/4 -skew-x-[18deg] bg-brand-navy-deep/25" />
        <Image src="/brand/art/cap-books.webp" alt="" width={720} height={480} className="absolute bottom-0 left-4 hidden h-[108%] w-64 object-contain object-bottom md:block" />
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <h2 className="text-2xl leading-tight font-bold sm:text-[1.75rem]">{title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-white/85 sm:text-[0.9375rem]">{description}</p>
          </div>
          <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
            <Link href={primary.href as never} className={cn(buttonVariants({ size: "lg" }), "shine bg-white bg-none text-brand-blue-deep shadow-none hover:bg-white/90")}>
              {primary.label} <ArrowRight aria-hidden="true" />
            </Link>
            {secondary ? (
              <Link href={secondary.href as never} className={cn(buttonVariants({ size: "lg", variant: "outline" }), "border-white/60 bg-transparent text-white shadow-none hover:border-white hover:bg-white/10 hover:text-white")}>
                {secondary.label}
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
