import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Bookmark, BookOpen, Heart, PlayCircle } from "lucide-react";
import { FilterPills, PageBanner, StatCard } from "@/components/layout/dashboard-parts";
import { EmptyState, PageLoading } from "@/components/states/states";
import { buttonVariants } from "@/components/ui/button";
import { CourseCard } from "@/features/courses/components/course-card";
import { getMyBookmarks } from "@/features/learning/queries";
import { getCoursesByIds } from "@/features/marketing/queries";
import { requirePortal } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Bookmarks" };

export default function BookmarksPage({ searchParams }: PageProps<"/student/bookmarks">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Bookmarks searchParams={searchParams} />
    </Suspense>
  );
}

async function Bookmarks({ searchParams }: { searchParams: PageProps<"/student/bookmarks">["searchParams"] }) {
  const access = await requirePortal("student", "/student/bookmarks");
  if (!access.ok) return null;
  const { show } = await searchParams;
  const supabase = await createClient();
  const [lessons, { data: saved }] = await Promise.all([
    getMyBookmarks(),
    supabase.from("wishlists").select("course_id").eq("user_id", access.user.id).order("created_at", { ascending: false }),
  ]);
  const courses = saved?.length ? await getCoursesByIds(saved.map((w) => w.course_id)) : [];
  const total = lessons.length + courses.length;
  const tab = show === "courses" || show === "lessons" ? show : "all";

  return (
    <>
      <PageBanner
        crumb="Bookmarks"
        title="Saved"
        accent="Bookmarks"
        description="Quickly access the courses and lessons you've saved."
        art="/brand/art/bookmark.webp"
        artKind="object"
        stats={
          <>
            <StatCard label="Total bookmarks" value={total} icon={Bookmark} tone="blue" />
            <StatCard label="Courses saved" value={courses.length} icon={BookOpen} tone="green" />
            <StatCard label="Lessons saved" value={lessons.length} icon={PlayCircle} tone="purple" />
            <StatCard label="Courses to revisit" value={new Set(lessons.map((l) => l.courseId)).size} icon={Heart} tone="amber" />
          </>
        }
      />
      {total === 0 ? (
        <EmptyState art="generic" icon={Bookmark} title="No bookmarks yet" description="Save a course to your wishlist, or use the Bookmark button on any lesson." action={<Link href="/courses" className={buttonVariants()}>Explore courses</Link>} />
      ) : (
        <div className="grid gap-8">
          <FilterPills
            label="Filter bookmarks"
            items={[
              { label: "All", href: "/student/bookmarks", active: tab === "all", count: total },
              { label: "Courses", href: "/student/bookmarks?show=courses", active: tab === "courses", count: courses.length },
              { label: "Lessons", href: "/student/bookmarks?show=lessons", active: tab === "lessons", count: lessons.length },
            ]}
          />
          {tab !== "lessons" && courses.length ? (
            <section aria-label="Saved courses">
              <h2 className="mb-4 text-lg font-bold text-brand-navy-deep">Saved Courses</h2>
              <div className="stagger grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{courses.map((c) => <CourseCard key={c.id} course={c} />)}</div>
            </section>
          ) : null}
          {tab !== "courses" && lessons.length ? (
            <section aria-label="Saved lessons">
              <h2 className="mb-4 text-lg font-bold text-brand-navy-deep">Saved Lessons</h2>
              <ul className="grid gap-3 md:grid-cols-2">
                {lessons.map((b) => (
                  <li key={b.id}>
                    <Link href={`/student/learn/${b.courseId}/${b.lessonId}`} className="group surface hover-lift flex items-center gap-4 p-4 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
                      <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-accent text-brand-blue"><PlayCircle className="size-6" aria-hidden="true" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold text-brand-navy-deep">{b.lessonTitle}</span>
                        <span className="block truncate text-sm text-muted-foreground">{b.courseTitle}</span>
                      </span>
                      <ArrowRight className="size-4 shrink-0 text-brand-blue transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {(tab === "courses" && !courses.length) || (tab === "lessons" && !lessons.length) ? <EmptyState icon={Bookmark} title="Nothing saved here yet" /> : null}
        </div>
      )}
    </>
  );
}
