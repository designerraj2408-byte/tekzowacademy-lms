import { cn } from "@/lib/utils";

/** Consistent header band for public content pages. */
export function PageHero({ eyebrow, title, description, children, image, className }: { eyebrow: string; title: React.ReactNode; description?: string; children?: React.ReactNode; image?: string; className?: string }) {
  return (
    <section className={cn("relative isolate overflow-hidden border-b bg-gradient-to-b from-brand-light/80 to-white", className)}>
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" className="absolute inset-y-0 right-0 -z-10 hidden h-full w-1/2 object-cover opacity-90 [mask-image:linear-gradient(to_right,transparent,black_35%)] lg:block" />
      ) : null}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(50rem_24rem_at_90%_-20%,rgba(53,188,235,0.16),transparent_60%)]" />
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="animate-in-up max-w-2xl">
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="mt-3 text-[2rem] leading-tight font-bold tracking-tight text-brand-navy sm:text-[2.5rem]">{title}</h1>
          {description ? <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">{description}</p> : null}
          {children ? <div className="mt-8 flex flex-col gap-3 sm:flex-row">{children}</div> : null}
        </div>
      </div>
    </section>
  );
}
