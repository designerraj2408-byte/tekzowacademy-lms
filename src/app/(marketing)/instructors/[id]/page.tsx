import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BookOpen, Briefcase } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/dashboard-parts";
import { CourseCard } from "@/features/courses/components/course-card";
import { initialsOf } from "@/features/marketing/format";
import { getPublicInstructor, getPublicInstructors } from "@/features/marketing/queries";
import { publicStorageUrl } from "@/lib/storage";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function generateStaticParams() {
  const list = await getPublicInstructors();
  return list.length ? list.map((i) => ({ id: i.id })) : [{ id: "00000000-0000-0000-0000-000000000000" }];
}

export async function generateMetadata({ params }: PageProps<"/instructors/[id]">): Promise<Metadata> {
  const { id } = await params;
  const data = UUID_RE.test(id) ? await getPublicInstructor(id) : null;
  if (!data) return { title: "Instructor not found", robots: { index: false } };
  return { title: `${data.instructor.full_name} — instructor`, description: data.instructor.headline || `Meet ${data.instructor.full_name}, an instructor at Tekzow Academy, and see the courses they teach.` };
}

export default function InstructorPage({ params }: PageProps<"/instructors/[id]">) {
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-7xl animate-pulse px-4 py-16" />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: PageProps<"/instructors/[id]">["params"] }) {
  const { id } = await params;
  const data = UUID_RE.test(id) ? await getPublicInstructor(id) : null;
  if (!data) notFound();
  const { instructor: i, courses } = data;
  const photo = publicStorageUrl("avatars", i.avatar_path);
  return (
    <>
      <section className="border-b bg-gradient-to-b from-brand-light/80 to-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <Breadcrumbs items={[{ label: "Instructors", href: "/instructors" }, { label: i.full_name }]} />
          <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-center">
            {photo ? (
              <Image src={photo} alt="" width={144} height={144} className="size-32 rounded-full object-cover ring-4 ring-white shadow-elevated" />
            ) : (
              <span className="grid size-32 place-items-center rounded-full bg-gradient-to-br from-brand-blue to-brand-navy text-4xl font-semibold text-white ring-4 ring-white shadow-elevated">{initialsOf(i.full_name)}</span>
            )}
            <div>
              <h1 className="text-[2rem] leading-tight font-bold text-brand-navy">{i.full_name}</h1>
              <p className="mt-1 text-brand-blue">{i.headline || "Instructor"}</p>
              <div className="mt-3 flex flex-wrap gap-4 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1.5"><BookOpen className="size-4" aria-hidden="true" />{i.course_count} {i.course_count === 1 ? "course" : "courses"}</span>
                {i.years_experience ? <span className="inline-flex items-center gap-1.5"><Briefcase className="size-4" aria-hidden="true" />{i.years_experience}+ years experience</span> : null}
              </div>
            </div>
          </div>
        </div>
      </section>
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[20rem_1fr] lg:px-8">
        <aside className="grid content-start gap-5">
          {i.bio ? <section className="surface p-5"><h2 className="text-sm font-semibold">About</h2><p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-muted-foreground">{i.bio}</p></section> : null}
          {i.expertise.length ? (
            <section className="surface p-5">
              <h2 className="text-sm font-semibold">Expertise</h2>
              <ul className="mt-3 flex flex-wrap gap-2">{i.expertise.map((e) => <li key={e} className="rounded-full bg-accent px-2.5 py-1 text-xs font-medium text-brand-navy">{e}</li>)}</ul>
            </section>
          ) : null}
        </aside>
        <div>
          <h2 className="text-xl font-semibold text-foreground">Courses taught</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{courses.map((c) => <CourseCard key={c.id} course={c} />)}</div>
        </div>
      </div>
    </>
  );
}
