import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Bookmark, BookOpen, Heart, PlayCircle } from "lucide-react";
import { FilterPills, PageBanner, StatCard } from "@/components/layout/dashboard-parts";
import { EmptyState, PageLoading } from "@/components/states/states";
import { buttonVariants } from "@/components/ui/button";
import { CourseCard } from "@/features/courses/components/course-card";
import { getMyBookmarks } from "@/features/learning/queries";
import { pathArt } from "@/features/marketing/format";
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
              <ul className="stagger grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {lessons.map((b) => (
                  <li key={b.id}>
                    <Link href={`/student/learn/${b.courseId}/${b.lessonId}`} className="group surface hover-lift flex h-full flex-col p-3 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
                      <span className="relative block aspect-[16/9] overflow-hidden rounded-xl">
                        <Image src={pathArt(b.courseTitle)} alt="" fill sizes="(min-width: 1280px) 400px, 50vw" className="object-cover" />
                        <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-[#efeafd] px-2.5 py-1 text-xs font-semibold text-[#6d4ed8]"><PlayCircle className="size-3.5" aria-hidden="true" />Lesson</span>
                        <span className="absolute top-2.5 right-2.5 grid size-8 place-items-center rounded-full bg-white text-brand-blue"><Bookmark className="size-4 fill-current" aria-hidden="true" /></span>
                      </span>
                      <span className="flex flex-1 flex-col px-2 pt-4 pb-2">
                        <span className="line-clamp-2 font-bold text-brand-navy-deep">{b.lessonTitle}</span>
                        <span className="mt-1 truncate text-sm text-muted-foreground">{b.courseTitle}</span>
                        <span className="mt-auto flex items-center gap-1.5 pt-4 text-sm font-semibold text-brand-blue">Open lesson <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" /></span>
                      </span>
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
