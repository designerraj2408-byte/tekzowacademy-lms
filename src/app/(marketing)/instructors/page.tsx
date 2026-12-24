import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { BookOpen } from "lucide-react";
import { PageHero } from "@/features/marketing/components/page-hero";
import { initialsOf } from "@/features/marketing/format";
import { getPublicInstructors } from "@/features/marketing/queries";
import { publicStorageUrl } from "@/lib/storage";

export const metadata: Metadata = {
  title: "Our instructors",
  description: "Meet the Tekzow Academy trainers who teach our courses and live classes.",
  alternates: { canonical: "/instructors" },
};

export default function InstructorsPage() {
  return (
    <>
      <PageHero eyebrow="Our instructors" title="Learn From People Who" accent="Know the Industry" cutout={{ src: "/brand/art/instructor.webp", width: 1200, height: 800 }} description="Trainers who teach the tools they use, run live classes and review your projects." />
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <Suspense fallback={<div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <div key={i} className="h-72 animate-pulse rounded-xl bg-muted" />)}</div>}>
          <List />
        </Suspense>
      </div>
    </>
  );
}

async function List() {
  const list = await getPublicInstructors();
  if (!list.length) return <p className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">Instructor profiles appear here once their courses are published.</p>;
  return (
    <ul className="stagger grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {list.map((i) => {
        const photo = publicStorageUrl("avatars", i.avatar_path);
        return (
          <li key={i.id}>
            <Link href={`/instructors/${i.id}`} className="group surface hover-lift flex h-full flex-col items-center p-6 text-center">
              {photo ? (
                <Image src={photo} alt="" width={112} height={112} className="size-24 rounded-full object-cover ring-4 ring-brand-light" />
              ) : (
                <span className="grid size-24 place-items-center rounded-full bg-gradient-to-br from-brand-cyan to-brand-blue text-2xl font-semibold text-white ring-4 ring-brand-light">{initialsOf(i.full_name)}</span>
              )}
              <h2 className="mt-4 font-semibold text-foreground">{i.full_name}</h2>
              <p className="text-sm text-brand-blue">{i.headline || "Instructor"}</p>
              {i.bio ? <p className="mt-3 line-clamp-3 text-sm text-muted-foreground">{i.bio}</p> : null}
              <div className="mt-auto flex w-full items-center justify-center gap-4 border-t pt-4 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1"><BookOpen className="size-3.5" aria-hidden="true" />{i.course_count} {i.course_count === 1 ? "course" : "courses"}</span>
                {i.years_experience ? <span>{i.years_experience}+ yrs experience</span> : null}
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
