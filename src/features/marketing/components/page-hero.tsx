import Image from "next/image";
import { Breadcrumbs, type Crumb } from "@/components/layout/dashboard-parts";
import { cn } from "@/lib/utils";

/** Angled bright-blue shapes and dots that sit behind a cut-out photo. */
export function HeroShapes({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0", className)}>
      <div className="absolute inset-y-0 right-[6%] w-[26%] -skew-x-[18deg] rounded-[2.5rem] bg-gradient-to-b from-[#0090ff] to-[#0a5cf5]" />
      <div className="absolute inset-y-0 right-[34%] w-[13%] -skew-x-[18deg] rounded-[2.5rem] bg-gradient-to-b from-[#bfe0ff] to-[#7dbcff]/60" />
      <div className="absolute top-0 right-[49%] h-[62%] w-[5%] -skew-x-[18deg] rounded-3xl bg-white/80" />
      <div className="absolute right-[-6%] bottom-0 h-[70%] w-[16%] -skew-x-[18deg] rounded-[2.5rem] bg-brand-navy-deep" />
      <div className="absolute top-8 right-[60%] size-20 bg-[radial-gradient(circle,#0a6cff_1.5px,transparent_1.6px)] [background-size:12px_12px] opacity-30" />
    </div>
  );
}

/**
 * Header band for public pages: chip, two-tone title and an optional cut-out
 * photo (transparent image) standing on angled brand shapes.
 */
export function PageHero({
  eyebrow,
  title,
  accent,
  description,
  children,
  cutout,
  photo,
  aside,
  crumbs,
  extra,
  className,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  /** Last part of the title, shown in bright blue. */
  accent?: React.ReactNode;
  description?: string;
  children?: React.ReactNode;
  /** Transparent image with its real pixel size. */
  cutout?: { src: string; width: number; height: number; alt?: string };
  /** Full-bleed photo on the right that fades into the light background. */
  photo?: string;
  /** Small floating card beside the cut-out, on wide screens. */
  aside?: React.ReactNode;
  crumbs?: Crumb[];
  /** Row under the buttons, e.g. small feature points. */
  extra?: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("relative isolate overflow-hidden border-b bg-gradient-to-br from-[#dcecff] via-[#eef6ff] to-white", className)}>
      {photo ? (
        <Image src={photo} alt="" width={1400} height={933} priority sizes="(min-width: 1024px) 62vw, 100vw" className="absolute inset-y-0 right-0 -z-10 h-full w-full object-cover opacity-25 [mask-image:linear-gradient(to_right,transparent,black_38%)] lg:w-[62%] lg:opacity-100" />
      ) : null}
      <div className="mx-auto grid max-w-7xl items-center gap-x-8 px-4 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:px-8">
        <div className="animate-in-up relative z-10 py-10 sm:py-14 lg:py-16">
          {crumbs ? <Breadcrumbs items={crumbs} className="mb-5" /> : null}
          {eyebrow ? <p className="inline-flex rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-brand-blue-deep shadow-card">{eyebrow}</p> : null}
          <h1 className={cn("text-[2.125rem] leading-[1.12] font-bold tracking-tight text-brand-navy-deep sm:text-[3.125rem]", eyebrow && "mt-5")}>
            {title}
            {accent ? <> <span className="text-brand-blue">{accent}</span></> : null}
          </h1>
          {description ? <p className="mt-4 max-w-xl text-base leading-relaxed text-[#41507a] sm:text-[1.0625rem]">{description}</p> : null}
          {children ? <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">{children}</div> : null}
          {extra ? <div className="mt-8">{extra}</div> : null}
        </div>
        {cutout ? (
          <div className="relative hidden h-full min-h-[22rem] self-stretch lg:block">
            <HeroShapes className="-right-[20%] left-[-6%]" />
            <Image
              src={cutout.src}
              alt={cutout.alt ?? ""}
              width={cutout.width}
              height={cutout.height}
              priority
              sizes="600px"
              className={cn("absolute bottom-0 max-h-[96%] object-contain object-bottom", aside ? "left-[-8%] w-[76%]" : "inset-x-0 mx-auto w-full")}
            />
            {aside ? <div className="absolute top-1/2 right-0 w-56 -translate-y-1/2 rotate-3">{aside}</div> : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
