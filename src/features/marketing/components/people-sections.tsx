import Image from "next/image";
import Link from "next/link";
import { Quote, Star } from "lucide-react";
import { initialsOf } from "@/features/marketing/format";
import { getPublicInstructors, getTestimonials } from "@/features/marketing/queries";
import { publicStorageUrl } from "@/lib/storage";
import { cn } from "@/lib/utils";
import { ArrowDot, Container, SectionTitle } from "./section-parts";

/** Instructor cards from the public directory. Hidden when there are none. */
export async function InstructorsSection({ title = "Learn From", accent = "Industry Experts", description, className }: { title?: string; accent?: string; description?: string; className?: string }) {
  const list = (await getPublicInstructors()).slice(0, 4);
  if (!list.length) return null;
  return (
    <section aria-label="Instructors" className={cn("py-12 sm:py-16", className)}>
      <Container>
        <SectionTitle title={title} accent={accent} description={description} link={{ href: "/instructors", label: "View all instructors" }} />
        <ul className={cn("stagger mt-8 grid gap-5 sm:grid-cols-2", list.length > 3 ? "lg:grid-cols-4" : "lg:grid-cols-3")}>
          {list.map((i) => {
            const photo = publicStorageUrl("avatars", i.avatar_path);
            return (
              <li key={i.id}>
                <Link href={`/instructors/${i.id}`} className="group surface hover-lift flex h-full flex-col overflow-hidden focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
                  <span className="relative grid h-44 place-items-center overflow-hidden bg-gradient-to-br from-[#e3f0ff] to-[#b9d9ff]">
                    <span aria-hidden="true" className="absolute inset-y-0 right-[8%] w-1/4 -skew-x-[18deg] bg-white/40" />
                    {photo ? (
                      <Image src={photo} alt="" fill sizes="(min-width: 1024px) 300px, 50vw" className="object-cover object-top" />
                    ) : (
                      <span className="bg-brand-gradient relative grid size-24 place-items-center rounded-full text-3xl font-bold text-white ring-4 ring-white">{initialsOf(i.full_name)}</span>
                    )}
                    {i.years_experience ? <span className="absolute right-3 bottom-3 rounded-full bg-white px-3 py-1 text-xs font-semibold text-brand-blue-deep">{i.years_experience}+ years</span> : null}
                  </span>
                  <span className="flex flex-1 items-end gap-3 p-4">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold text-brand-navy-deep">{i.full_name}</span>
                      <span className="block truncate text-sm font-medium text-brand-blue-deep">{i.headline || "Instructor"}</span>
                      <span className="mt-1 line-clamp-1 text-xs text-muted-foreground">{i.expertise.length ? i.expertise.slice(0, 3).join(", ") : `${i.course_count} ${i.course_count === 1 ? "course" : "courses"}`}</span>
                    </span>
                    <ArrowDot />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}

/** Published testimonials (managed in Admin). Hidden when there are none. */
export async function StoriesSection({ title = "What Our", accent = "Learners Say", limit = 3, className }: { title?: string; accent?: string; limit?: number; className?: string }) {
  const items = (await getTestimonials()).slice(0, limit);
  if (!items.length) return null;
  return (
    <section aria-label="Student stories" className={cn("py-12 sm:py-16", className)}>
      <Container>
        <SectionTitle title={title} accent={accent} align="center" />
        <ul className="stagger mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {items.map((t) => (
            <li key={t.id} className="surface hover-lift flex min-w-0 flex-col p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid size-12 shrink-0 place-items-center rounded-full bg-accent text-sm font-bold text-brand-blue-deep">{initialsOf(t.name)}</span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-brand-navy-deep">{t.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{[t.course_title, t.role].filter(Boolean).join(" · ")}</p>
                  </div>
                </div>
                <Quote className="size-8 shrink-0 rotate-180 fill-brand-blue text-brand-blue" aria-hidden="true" />
              </div>
              <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-[#41507a]">{t.quote}</blockquote>
              {t.rating ? (
                <div className="mt-4 flex gap-0.5" role="img" aria-label={`${t.rating} out of 5`}>
                  {Array.from({ length: 5 }, (_, i) => <Star key={i} className={cn("size-4", i < t.rating! ? "fill-amber-400 text-amber-400" : "text-border")} aria-hidden="true" />)}
                </div>
              ) : null}
              {t.outcome ? <p className="mt-4 w-fit rounded-full bg-success/10 px-2.5 py-1 text-xs font-medium text-success">{t.outcome}</p> : null}
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
