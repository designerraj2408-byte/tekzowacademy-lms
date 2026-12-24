import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Heart } from "lucide-react";
import { PageBanner } from "@/components/layout/dashboard-parts";
import { EmptyState, PageLoading } from "@/components/states/states";
import { buttonVariants } from "@/components/ui/button";
import { CourseCard } from "@/features/courses/components/course-card";
import { getCoursesByIds } from "@/features/marketing/queries";
import { requirePortal } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Wishlist" };

export default function WishlistPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <Wishlist />
    </Suspense>
  );
}

async function Wishlist() {
  const access = await requirePortal("student", "/student/wishlist");
  if (!access.ok) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("wishlists").select("course_id, created_at").order("created_at", { ascending: false });
  const ids = (data ?? []).map((w) => w.course_id);
  const found = ids.length ? await getCoursesByIds(ids) : [];
  const courses = ids.map((id) => found.find((c) => c.id === id)).filter((c) => c !== undefined);
  return (
    <>
      <PageBanner crumb="Wishlist" title="Your" accent="Wishlist" art="/brand/art/bookmark.webp" artKind="object" description="Courses you've saved for later." />
      {courses.length === 0 ? (
        <EmptyState
          art="courses"
          icon={Heart}
          title="Your wishlist is empty"
          description="Use “Save to wishlist” on any course page to keep it here."
          action={<Link href="/courses" className={buttonVariants()}>Explore courses</Link>}
        />
      ) : (
        <div className="stagger grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{courses.map((c) => <CourseCard key={c.id} course={c} />)}</div>
      )}
    </>
  );
}
