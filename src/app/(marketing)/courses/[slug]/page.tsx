import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Award, Check, CircleHelp, ClipboardList, Clock, FileQuestion, FileText, Globe, Infinity, Layers, LayoutGrid, Lock, PlayCircle, Radio, Smartphone, Star, UserRound, Video } from "lucide-react";
import { WishlistButton } from "@/features/wishlist/components/wishlist-button";
import { TrackRecentlyViewed } from "@/features/wishlist/components/recently-viewed";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { Breadcrumbs } from "@/components/layout/dashboard-parts";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { CourseCard, CourseThumbnail, LevelBadge, formatDuration } from "@/features/courses/components/course-card";
import { PriceTag } from "@/features/courses/components/price-tag";
import { EnrollCta, EnrollCtaFallback } from "@/features/learning/components/enroll-cta";
import { CourseReviews } from "@/features/community/components/course-reviews";
import { FORMAT_LABEL, LEVEL_LABEL } from "@/features/courses/constants";
import { getCourseBySlug, getPublishedCourseSlugs, searchCatalog, type CourseDetail } from "@/features/courses/queries";
import { HeroShapes } from "@/features/marketing/components/page-hero";
import { CtaBanner } from "@/features/marketing/components/section-parts";
import { cn } from "@/lib/utils";
import { publicStorageUrl } from "@/lib/storage";

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

async function loadCourse(slug: string) {
  if (!SLUG_RE.test(slug) || slug.length > 120) return null;
  return getCourseBySlug(slug);
}

export async function generateStaticParams() {
  const slugs = await getPublishedCourseSlugs();
  // At least one sample param is required for build-time validation.
  return slugs.length ? slugs.map((c) => ({ slug: c.slug })) : [{ slug: "__placeholder__" }];
}

export async function generateMetadata({ params }: PageProps<"/courses/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const course = await loadCourse(slug);
  if (!course) return { title: "Course not found", robots: { index: false } };
  const image = publicStorageUrl("course-thumbnails", course.thumbnail_path);
  return {
    title: course.title,
    description: course.short_description || undefined,
    alternates: { canonical: `/courses/${course.slug}` },
    openGraph: {
      title: course.title,
      description: course.short_description || undefined,
      type: "website",
      images: image ? [{ url: image }] : undefined,
    },
  };
}

export default function CourseDetailPage({ params }: PageProps<"/courses/[slug]">) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <CourseDetailContent params={params} />
    </Suspense>
  );
}

async function CourseDetailContent({ params }: { params: PageProps<"/courses/[slug]">["params"] }) {
  const { slug } = await params;
  const course = await loadCourse(slug);
  if (!course) notFound();

  const lessonCount = course.sections.reduce((n, s) => n + s.lessons.length, 0);
  const previewCount = course.sections.reduce((n, s) => n + s.lessons.filter((l) => l.is_preview).length, 0);
  const countType = (t: string) => course.sections.reduce((n, s) => n + s.lessons.filter((l) => l.lesson_type === t).length, 0);
  const videoCount = countType("video");
  const assignmentCount = countType("assignment");
  const quizCount = countType("quiz");
  const duration = formatDuration(course.duration_minutes);
  const anchors = [
    { id: "overview", label: "Overview", icon: LayoutGrid },
    { id: "curriculum", label: "Curriculum", icon: Layers },
    ...(course.instructors.length ? [{ id: "instructor", label: "Instructor", icon: UserRound }] : []),
    ...(course.faq.length ? [{ id: "faq", label: "FAQ", icon: CircleHelp }] : []),
    { id: "reviews", label: "Reviews", icon: Star },
  ];

  const hasSide = course.outcomes.length + course.prerequisites.length + course.skills.length > 0;

  const purchase = (
    <div className="surface relative overflow-hidden rounded-3xl shadow-elevated">
      <div className="grid gap-4 p-5 sm:p-6">
        <PriceTag size="lg" priceMinor={course.pricing?.price_minor} saleMinor={course.pricing?.sale_price_minor} currency={course.pricing?.currency} />
        <Suspense fallback={<EnrollCtaFallback />}>
          <EnrollCta
            courseId={course.id}
            slug={course.slug}
            hasPricing={Boolean(course.pricing)}
            isFree={(course.pricing?.sale_price_minor ?? course.pricing?.price_minor) === 0}
          />
        </Suspense>
        <Suspense fallback={null}>
          <WishlistSlot courseId={course.id} slug={course.slug} />
        </Suspense>
        <ul className="grid gap-2.5 border-t pt-4 text-sm text-muted-foreground">
          {course.pricing ? (
            <li className="flex items-center gap-2.5">
              <Infinity className="size-4 text-brand-blue-deep" aria-hidden="true" />
              {course.pricing.access_type === "lifetime" ? "Lifetime access" : `${course.pricing.validity_days} days of access`}
            </li>
          ) : null}
          {lessonCount ? (
            <li className="flex items-center gap-2.5"><PlayCircle className="size-4 text-brand-blue-deep" aria-hidden="true" />{lessonCount} {lessonCount === 1 ? "lesson" : "lessons"}{previewCount ? ` · ${previewCount} free preview` : ""}</li>
          ) : null}
          {duration ? <li className="flex items-center gap-2.5"><Clock className="size-4 text-brand-blue-deep" aria-hidden="true" />{duration} of learning</li> : null}
          {course.format !== "self_paced" ? <li className="flex items-center gap-2.5"><Radio className="size-4 text-brand-blue-deep" aria-hidden="true" />Live classes with your instructor</li> : null}
          {videoCount ? <li className="flex items-center gap-2.5"><Video className="size-4 text-brand-blue-deep" aria-hidden="true" />{videoCount} recorded video {videoCount === 1 ? "lesson" : "lessons"}, watch anytime</li> : null}
          {assignmentCount ? <li className="flex items-center gap-2.5"><ClipboardList className="size-4 text-brand-blue-deep" aria-hidden="true" />{assignmentCount} practical {assignmentCount === 1 ? "assignment" : "assignments"}</li> : null}
          {quizCount ? <li className="flex items-center gap-2.5"><FileQuestion className="size-4 text-brand-blue-deep" aria-hidden="true" />{quizCount} {quizCount === 1 ? "quiz" : "quizzes"}</li> : null}
          <li className="flex items-center gap-2.5"><Smartphone className="size-4 text-brand-blue-deep" aria-hidden="true" />Learn on desktop, tablet and phone</li>
          <li className="flex items-center gap-2.5"><Award className="size-4 text-brand-blue-deep" aria-hidden="true" />Verifiable certificate on completion</li>
        </ul>
      </div>
    </div>
  );

  return (
    <>
      <CourseJsonLd course={course} />
      <TrackRecentlyViewed slug={course.slug} title={course.title} />
      <section className="relative overflow-hidden border-b bg-gradient-to-br from-[#dcecff] via-[#eef6ff] to-white">
        <HeroShapes className="left-[38%] hidden opacity-90 xl:block" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-10 lg:px-8 lg:py-12">
          <Image src="/brand/art/student-laptop.webp" alt="" width={1200} height={800} loading="eager" sizes="470px" className="absolute right-[24rem] bottom-0 hidden w-[27rem] xl:block" />
          <div className="relative xl:max-w-[29rem]">
            <Breadcrumbs items={[{ label: "Courses", href: "/courses" }, { label: course.category.name, href: `/courses?category=${course.category.slug}` }, { label: course.title }]} />
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <LevelBadge level={course.level} />
              <span className="inline-flex h-6 items-center rounded-full bg-white px-2.5 text-xs font-medium text-brand-blue-deep">{course.category.name}</span>
            </div>
            <h1 className="mt-4 text-[2rem] leading-[1.12] font-bold text-brand-navy-deep sm:text-[2.75rem]">{course.title}</h1>
            {course.short_description ? <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground">{course.short_description}</p> : null}
            {course.instructors.length ? (
              <p className="mt-6 flex items-center gap-3 text-sm text-muted-foreground">
                <span className="flex -space-x-2" aria-hidden="true">
                  {course.instructors.slice(0, 3).map((i) => (
                    <span key={i.name} className="grid size-8 place-items-center rounded-full bg-brand-navy text-[11px] font-semibold text-white ring-2 ring-white">{initials(i.name)}</span>
                  ))}
                </span>
                <span>Taught by <span className="font-medium text-foreground">{course.instructors.map((i) => i.name).join(", ")}</span></span>
              </p>
            ) : null}
            <dl className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4 xl:grid-cols-2">
              <Fact icon={Layers} label="Level" value={LEVEL_LABEL[course.level]} />
              <Fact icon={Video} label="Format" value={FORMAT_LABEL[course.format]} />
              <Fact icon={Clock} label="Duration" value={duration ?? "Self-paced"} />
              <Fact icon={Globe} label="Language" value={course.language} />
            </dl>
          </div>
          <div id="enroll" className="relative scroll-mt-24">{purchase}</div>
        </div>
      </section>

      <nav aria-label="On this page" className="sticky top-[4.5rem] z-30 bg-background/95 py-3 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <ul className="flex gap-1.5 overflow-x-auto rounded-2xl bg-[#e3f0ff] p-1.5 [scrollbar-width:none]">
          {anchors.map((a, i) => (
            <li key={a.id}>
              <a href={`#${a.id}`} className={cn("inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-colors", i === 0 ? "bg-brand-gradient text-white" : "text-brand-navy-deep hover:bg-accent hover:text-brand-blue")}>
                <a.icon className="size-4" aria-hidden="true" />
                {a.label}
              </a>
            </li>
          ))}
          <li className="ml-auto hidden md:block"><a href="#enroll" className="inline-flex h-10 items-center rounded-full bg-white px-5 text-sm font-semibold text-brand-blue-deep hover:text-brand-navy">Enroll</a></li>
        </ul>
        </div>
      </nav>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <div id="overview" className={cn("grid scroll-mt-40 items-start gap-8", hasSide && "lg:grid-cols-[minmax(0,1fr)_400px]")}>
          <div className="grid min-w-0 gap-6">
            {course.description ? (
              <Section title="Course" accent="Overview">
                <div className="grid max-w-3xl gap-4 text-[0.9375rem] leading-relaxed text-foreground/85">
                  {course.description.split(/\n{2,}/).map((para, i) => <p key={i} className="whitespace-pre-line">{para}</p>)}
                </div>
              </Section>
            ) : null}
            <CourseThumbnail path={course.thumbnail_path} title={course.title} category={course.category.name} priority sizes="(min-width: 1024px) 780px, 100vw" className="rounded-3xl shadow-card" />
          </div>
          {hasSide ? (
            <div className="grid gap-5">
            {course.outcomes.length ? (
              <Section panel title="What You'll" accent="Learn">
                <ul className="grid gap-3">
                  {course.outcomes.map((o) => (
                    <li key={o} className="flex gap-3 text-sm text-foreground">
                      <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-brand-blue text-white"><Check className="size-3.5" strokeWidth={2.5} aria-hidden="true" /></span>
                      {o}
                    </li>
                  ))}
                </ul>
              </Section>
            ) : null}
            {course.prerequisites.length ? (
              <Section panel title="Requirements">
                <ul className="grid gap-2.5 text-sm text-foreground">
                  {course.prerequisites.map((p) => (
                    <li key={p} className="flex gap-3"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-brand-blue-deep" aria-hidden="true" />{p}</li>
                  ))}
                </ul>
              </Section>
            ) : null}
            {course.skills.length ? (
              <Section panel title="Skills You'll" accent="Gain">
                <ul className="flex flex-wrap gap-2">
                  {course.skills.map((sk) => <li key={sk} className="rounded-full border bg-white px-3 py-1.5 text-sm font-medium text-foreground">{sk}</li>)}
                </ul>
              </Section>
            ) : null}
            </div>
          ) : null}
        </div>

        <div className="mt-12 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_400px]">
          <div className="grid min-w-0 gap-12">
          <Section id="curriculum" title="Course" accent="Curriculum" description={course.sections.length ? `${course.sections.length} ${course.sections.length === 1 ? "module" : "modules"} · ${lessonCount} ${lessonCount === 1 ? "lesson" : "lessons"}${duration ? ` · ${duration}` : ""}` : undefined}>
            {course.sections.length === 0 ? (
              <p className="surface p-5 text-sm text-muted-foreground">The syllabus will be published soon.</p>
            ) : (
              <Accordion multiple defaultValue={[course.sections[0].id]} className="surface overflow-hidden">
                {course.sections.map((s, i) => (
                  <AccordionItem key={s.id} value={s.id}>
                    <AccordionTrigger className="items-center gap-4 rounded-none px-5 py-4 hover:bg-muted/40">
                      <span className="flex min-w-0 flex-1 items-center gap-3">
                        <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-accent text-xs font-bold text-brand-blue-deep tabular-nums">{i + 1}</span>
                        <span className="truncate text-[0.9375rem] font-semibold text-foreground">{s.title}</span>
                      </span>
                      <span className="mr-2 shrink-0 text-xs font-normal text-muted-foreground">
                        {s.lessons.length} {s.lessons.length === 1 ? "lesson" : "lessons"}
                      </span>
                    </AccordionTrigger>
                    <AccordionContent className="pb-0">
                      {s.lessons.length ? (
                        <ul className="border-t bg-muted/20 px-3 py-2">
                          {s.lessons.map((l) => (
                            <li key={l.id} className="flex items-center gap-3 rounded-lg px-2 py-2.5 text-sm">
                              {l.lesson_type === "video" ? (
                                <PlayCircle className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                              ) : (
                                <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                              )}
                              {l.is_preview ? (
                                <Link href={`/student/learn/${course.id}/${l.id}`} className="min-w-0 flex-1 truncate font-medium text-brand-blue-deep hover:text-brand-navy">{l.title}</Link>
                              ) : (
                                <span className="min-w-0 flex-1 truncate text-foreground">{l.title}</span>
                              )}
                              {l.is_preview ? <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-brand-blue-deep">Preview</span> : <Lock className="size-3.5 shrink-0 text-muted-foreground/60" aria-label="Enrol to unlock" />}
                              {l.duration_seconds ? (
                                <span className="w-12 shrink-0 text-right text-xs text-muted-foreground tabular-nums">{Math.max(1, Math.round(l.duration_seconds / 60))} min</span>
                              ) : null}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="border-t px-5 py-3 text-sm text-muted-foreground">Lessons coming soon.</p>
                      )}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            )}
          </Section>
          {course.faq.length ? (
            <Section id="faq" title="Frequently Asked" accent="Questions">
              <Accordion className="surface px-5">
                {course.faq.map((f) => (
                  <AccordionItem key={f.question} value={f.question}>
                    <AccordionTrigger className="py-4 text-[0.9375rem]">{f.question}</AccordionTrigger>
                    <AccordionContent className="pb-4 text-sm whitespace-pre-line text-muted-foreground">{f.answer}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </Section>
          ) : null}
          </div>
          <div className="grid gap-10">
          {course.instructors.length ? (
            <Section id="instructor" title="Meet Your" accent={course.instructors.length > 1 ? "Instructors" : "Instructor"}>
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
                {course.instructors.map((i) => (
                  <li key={i.name} className="surface flex items-center gap-4 p-5">
                    <span className="grid bg-brand-gradient size-16 shrink-0 place-items-center rounded-full text-lg font-semibold text-white" aria-hidden="true">{initials(i.name)}</span>
                    <div>
                      <p className="font-semibold text-foreground">{i.name}</p>
                      <p className="text-sm text-muted-foreground">Tekzow Academy mentor</p>
                    </div>
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}
          <Section id="reviews" title="Student" accent="Reviews">
            <Suspense fallback={<div className="surface h-24 animate-pulse bg-muted/60" aria-hidden="true" />}>
              <CourseReviews courseId={course.id} slug={course.slug} />
            </Suspense>
          </Section>
          </div>
        </div>
      </div>

      <Suspense fallback={null}>
        <RelatedCourses categorySlug={course.category.slug} excludeId={course.id} />
      </Suspense>
      <CtaBanner className="pt-14" title="Ready to Start Learning?" description="Enrol today, learn at your pace and earn a certificate anyone can verify." primary={{ href: "/courses", label: "Explore all courses" }} secondary={{ href: "/contact", label: "Talk to an advisor" }} />
    </>
  );
}

async function RelatedCourses({ categorySlug, excludeId }: { categorySlug: string; excludeId: string }) {
  const { courses } = await searchCatalog({ q: "", category: categorySlug, sort: "newest", page: 1 });
  const related = courses.filter((c) => c.id !== excludeId).slice(0, 4);
  if (!related.length) return null;
  return (
    <section aria-labelledby="related-title" className="border-t bg-white py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 id="related-title" className="text-[1.375rem] font-bold text-brand-navy-deep">Related <span className="text-brand-blue">Courses</span></h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {related.map((c) => <CourseCard key={c.id} course={c} />)}
        </div>
      </div>
    </section>
  );
}

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
}

function Fact({ icon: Icon, label, value }: { icon: typeof Clock; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-brand-blue shadow-card"><Icon className="size-5" aria-hidden="true" /></span>
      <div className="flex min-w-0 flex-col-reverse">
        <dd className="text-sm font-bold text-brand-navy-deep">{value}</dd>
        <dt className="text-xs text-[#41507a]">{label}</dt>
      </div>
    </div>
  );
}

function Section({ id, title, accent, description, panel, children }: { id?: string; /** Light-blue card. */ panel?: boolean; title: string; accent?: string; description?: string; children: React.ReactNode }) {
  return (
    <section id={id} className={cn("scroll-mt-40", panel && "rounded-3xl bg-gradient-to-br from-[#dcebff] to-[#eef6ff] p-6")}>
      <div className="mb-5">
        <h2 className="text-[1.375rem] font-bold text-brand-navy-deep">{title}{accent ? <> <span className="text-brand-blue">{accent}</span></> : null}</h2>
        {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}

function CourseJsonLd({ course }: { course: CourseDetail }) {
  const data = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: course.title,
    description: course.short_description || course.title,
    provider: { "@type": "Organization", name: "Tekzow Academy" },
    inLanguage: course.language,
    ...(course.pricing
      ? {
          offers: {
            "@type": "Offer",
            category: "Paid",
            price: ((course.pricing.sale_price_minor ?? course.pricing.price_minor) / 100).toFixed(2),
            priceCurrency: course.pricing.currency,
          },
        }
      : {}),
  };
  return (
    <script
      type="application/ld+json"
      // Escape "<" so content can't close the script tag.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

function DetailSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="h-72 animate-pulse border-b bg-white" />
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 sm:px-6">
        <div className="h-40 animate-pulse rounded-xl bg-muted" />
        <div className="h-64 animate-pulse rounded-xl bg-muted" />
      </div>
    </div>
  );
}

async function WishlistSlot({ courseId, slug }: { courseId: string; slug: string }) {
  const user = await getCurrentUser();
  let saved = false;
  if (user) {
    const supabase = await createClient();
    const { data } = await supabase.from("wishlists").select("course_id").eq("course_id", courseId).maybeSingle();
    saved = Boolean(data);
  }
  return <WishlistButton courseId={courseId} slug={slug} initial={saved} signedIn={Boolean(user)} />;
}
