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
    <ul className={cn("surface grid gap-y-5 p-5 shadow-elevated sm:grid-cols-2 sm:p-6 lg:grid-cols-4 lg:divide-x", className)}>
      {items.map((f) => (
        <li key={f.title} className="flex items-center gap-3.5 lg:px-5 lg:first:pl-0 lg:last:pr-0">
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

/** Icon columns separated by thin lines, without card frames. */
export function IconColumns({ items, className }: { items: { icon: LucideIcon; title: string; body: string }[]; className?: string }) {
  return (
    <ul className={cn("grid gap-x-0 gap-y-7 sm:grid-cols-4 sm:divide-x", className)}>
      {items.map((f) => (
        <li key={f.title} className="flex items-start gap-4 sm:block sm:px-4 sm:text-center sm:first:pl-0 sm:last:pr-0">
          <span className="grid size-14 shrink-0 place-items-center rounded-full bg-accent text-brand-blue sm:mx-auto"><f.icon className="size-7" strokeWidth={1.75} aria-hidden="true" /></span>
          <div>
            <p className="font-semibold text-brand-navy-deep sm:mt-3.5 sm:text-sm">{f.title}</p>
            <p className="mt-1 text-[0.8125rem] leading-relaxed text-muted-foreground">{f.body}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Deep-blue call-to-action with 3D artwork and cyan waves. */
export function CtaBanner({
  title,
  accent,
  description,
  primary,
  secondary,
  art = { src: "/brand/art/cap-books.webp", width: 720, height: 480 },
  className,
}: {
  title: string;
  /** Last part of the title, in light cyan on its own line. */
  accent?: string;
  description: string;
  primary: { href: string; label: string };
  secondary?: { href: string; label: string };
  art?: { src: string; width: number; height: number };
  className?: string;
}) {
  return (
    <section className={cn("px-4 pb-16 sm:px-6 lg:px-8", className)}>
      <div className="relative isolate mx-auto max-w-7xl rounded-3xl bg-gradient-to-r from-[#0a74f0] via-[#0650b8] to-[#053a94] px-6 py-8 text-white sm:px-10 md:pl-80 lg:pr-16">
        <svg aria-hidden="true" viewBox="0 0 420 160" preserveAspectRatio="none" className="absolute right-0 bottom-0 -z-10 h-2/5 w-52 rounded-br-3xl sm:h-full sm:w-[26rem] sm:rounded-r-3xl">
          <path d="M60 160 C 170 118 210 172 290 128 C 350 92 350 30 410 0 H420 V160 Z" fill="#00b2ff" />
          <path d="M210 160 C 300 148 330 118 360 80 C 380 56 400 44 420 40 V160 Z" fill="#0a7bff" />
        </svg>
        <Image src={art.src} alt="" width={art.width} height={art.height} className="absolute bottom-0 left-5 hidden h-[118%] w-68 object-contain object-bottom md:block" />
        <div className="flex flex-col gap-6 md:border-l md:border-white/30 md:pl-9 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <h2 className="text-2xl leading-tight font-bold sm:text-[1.875rem]">
              {title}
              {accent ? <> <span className="text-[#8fdcff] sm:block">{accent}</span></> : null}
            </h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-white/90 sm:text-[0.9375rem]">{description}</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap lg:shrink-0 lg:flex-nowrap">
            <Link href={primary.href as never} className={cn(buttonVariants({ size: "lg" }), "shine h-12 rounded-full bg-white bg-none px-7 text-brand-navy-deep shadow-none hover:bg-white/90")}>
              {primary.label} <ArrowRight className="text-brand-blue" aria-hidden="true" />
            </Link>
            {secondary ? (
              <Link href={secondary.href as never} className={cn(buttonVariants({ size: "lg", variant: "outline" }), "h-12 rounded-full border-white/70 bg-[#053a94]/60 px-6 text-white shadow-none hover:border-white hover:bg-[#053a94] hover:text-white")}>
                {secondary.label}
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
