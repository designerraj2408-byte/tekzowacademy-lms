import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Check, ChevronRight, Clock, FileText, Globe, Layers, PlayCircle, Video } from "lucide-react";
import { CourseThumbnail, formatDuration } from "@/features/courses/components/course-card";
import { PriceTag } from "@/features/courses/components/price-tag";
import { EnrollCta, EnrollCtaFallback } from "@/features/learning/components/enroll-cta";
import { CourseReviews } from "@/features/community/components/course-reviews";
import { FORMAT_LABEL, LEVEL_LABEL } from "@/features/courses/constants";
import { getCourseBySlug, getPublishedCourseSlugs, type CourseDetail } from "@/features/courses/queries";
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
  const duration = formatDuration(course.duration_minutes);

  return (
    <>
      <CourseJsonLd course={course} />
      <section className="bg-brand-navy text-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:py-14">
          <div>
            <nav aria-label="Breadcrumb" className="text-sm text-white/60">
              <ol className="flex flex-wrap items-center gap-1">
                <li>
                  <Link href="/courses" className="hover:text-white">
                    Courses
                  </Link>
                </li>
                <ChevronRight className="size-3.5" aria-hidden="true" />
                <li>
                  <Link href={`/courses?category=${course.category.slug}`} className="hover:text-white">
                    {course.category.name}
                  </Link>
                </li>
              </ol>
            </nav>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">{course.title}</h1>
            {course.short_description ? (
              <p className="mt-3 max-w-2xl text-lg text-white/75">{course.short_description}</p>
            ) : null}
            <dl className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/80">
              <Meta icon={Layers} label="Level" value={LEVEL_LABEL[course.level]} />
              <Meta icon={Video} label="Format" value={FORMAT_LABEL[course.format]} />
              <Meta icon={Globe} label="Language" value={course.language} />
              {duration ? <Meta icon={Clock} label="Duration" value={duration} /> : null}
              {lessonCount ? <Meta icon={PlayCircle} label="Lessons" value={String(lessonCount)} /> : null}
            </dl>
            {course.instructors.length ? (
              <p className="mt-4 text-sm text-white/70">
                Taught by <span className="font-medium text-white">{course.instructors.map((i) => i.name).join(", ")}</span>
              </p>
            ) : null}
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="grid gap-10 lg:order-1">
          {course.outcomes.length ? (
            <Section title="What you'll learn">
              <ul className="grid gap-3 sm:grid-cols-2">
                {course.outcomes.map((o) => (
                  <li key={o} className="flex gap-2 text-sm">
                    <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
                    {o}
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}

          {course.description ? (
            <Section title="About this course">
              <div className="grid gap-3 text-sm leading-relaxed text-foreground/90">
                {course.description.split(/\n{2,}/).map((para, i) => (
                  <p key={i} className="whitespace-pre-line">
                    {para}
                  </p>
                ))}
              </div>
            </Section>
          ) : null}

          {course.prerequisites.length ? (
            <Section title="Prerequisites">
              <ul className="grid list-disc gap-1.5 pl-5 text-sm">
                {course.prerequisites.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </Section>
          ) : null}

          <Section title="Syllabus">
            {course.sections.length === 0 ? (
              <p className="text-sm text-muted-foreground">The syllabus will be published soon.</p>
            ) : (
              <div className="divide-y rounded-xl border bg-card">
                {course.sections.map((s, i) => (
                  <details key={s.id} open={i === 0} className="group">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-4 font-medium focus-visible:outline-none">
                      <span>
                        <span className="mr-2 text-sm text-muted-foreground">Module {i + 1}</span>
                        {s.title}
                      </span>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {s.lessons.length} {s.lessons.length === 1 ? "lesson" : "lessons"}
                      </span>
                    </summary>
                    {s.lessons.length ? (
                      <ul className="grid gap-1 px-4 pb-4">
                        {s.lessons.map((l) => (
                          <li key={l.id} className="flex items-center gap-3 rounded-md px-2 py-1.5 text-sm">
                            {l.lesson_type === "video" ? (
                              <PlayCircle className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                            ) : (
                              <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                            )}
                            {l.is_preview ? (
                              <Link
                                href={`/student/learn/${course.id}/${l.id}`}
                                className="flex-1 font-medium text-brand-blue-deep hover:underline"
                              >
                                {l.title}
                              </Link>
                            ) : (
                              <span className="flex-1">{l.title}</span>
                            )}
                            {l.is_preview ? (
                              <span className="rounded-md bg-accent px-1.5 py-0.5 text-xs font-medium">Preview</span>
                            ) : null}
                            {l.duration_seconds ? (
                              <span className="text-xs text-muted-foreground tabular-nums">
                                {Math.max(1, Math.round(l.duration_seconds / 60))} min
                              </span>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </details>
                ))}
              </div>
            )}
          </Section>

          {course.faq.length ? (
            <Section title="FAQ">
              <div className="divide-y rounded-xl border bg-card">
                {course.faq.map((f) => (
                  <details key={f.question} className="p-4">
                    <summary className="cursor-pointer font-medium">{f.question}</summary>
                    <p className="mt-2 text-sm whitespace-pre-line text-muted-foreground">{f.answer}</p>
                  </details>
                ))}
              </div>
            </Section>
          ) : null}
          <Section title="Student reviews">
            <Suspense fallback={<div className="h-24 animate-pulse rounded-xl bg-muted" aria-hidden="true" />}>
              <CourseReviews courseId={course.id} slug={course.slug} />
            </Suspense>
          </Section>
        </div>

        <aside className="lg:order-2 lg:-mt-48">
          <div className="sticky top-24 overflow-hidden rounded-xl border bg-card shadow-md">
            <CourseThumbnail
              path={course.thumbnail_path}
              title={course.title}
              categoryName={course.category.name}
              priority
              sizes="380px"
            />
            <div className="grid gap-4 p-5">
              <PriceTag
                size="lg"
                priceMinor={course.pricing?.price_minor}
                saleMinor={course.pricing?.sale_price_minor}
                currency={course.pricing?.currency}
              />
              <Suspense fallback={<EnrollCtaFallback />}>
                <EnrollCta
                  courseId={course.id}
                  slug={course.slug}
                  hasPricing={Boolean(course.pricing)}
                  isFree={(course.pricing?.sale_price_minor ?? course.pricing?.price_minor) === 0}
                />
              </Suspense>
              {course.pricing ? (
                <p className="text-xs text-muted-foreground">
                  {course.pricing.access_type === "lifetime"
                    ? "Lifetime access to course content."
                    : `Access for ${course.pricing.validity_days} days from enrolment.`}
                </p>
              ) : null}
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}

function Meta({ icon: Icon, label, value }: { icon: typeof Clock; label: string; value: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <Icon className="size-4 text-brand-cyan" aria-hidden="true" />
      <dt className="sr-only">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-4 text-xl font-semibold tracking-tight">{title}</h2>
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
      <div className="h-64 animate-pulse bg-brand-navy/90" />
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 sm:px-6">
        <div className="h-40 animate-pulse rounded-xl bg-muted" />
        <div className="h-64 animate-pulse rounded-xl bg-muted" />
      </div>
    </div>
  );
}
