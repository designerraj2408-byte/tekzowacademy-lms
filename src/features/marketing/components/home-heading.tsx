import { cn } from "@/lib/utils";

/** Compact home page heading: small blue label over a navy title. */
export function HomeHeading({ id, eyebrow, title, description, className }: { id: string; eyebrow: string; title: React.ReactNode; description?: string; className?: string }) {
  return (
    <div className={className}>
      <p className="eyebrow">{eyebrow}</p>
      <h2 id={id} className={cn("mt-1.5 text-[1.625rem] leading-[1.15] font-bold tracking-tight text-brand-navy-deep sm:text-[2rem]")}>{title}</h2>
      {description ? <p className="mt-2.5 max-w-md text-[0.9375rem] leading-relaxed text-[#41507a]">{description}</p> : null}
    </div>
  );
}
