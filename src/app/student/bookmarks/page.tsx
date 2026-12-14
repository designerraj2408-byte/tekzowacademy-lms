import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Bookmark } from "lucide-react";
import { PageHeader } from "@/components/layout/dashboard-parts";
import { EmptyState, PageLoading } from "@/components/states/states";
import { getMyBookmarks } from "@/features/learning/queries";
import { requirePortal } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Bookmarks" };

export default function BookmarksPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <Bookmarks />
    </Suspense>
  );
}

async function Bookmarks() {
  const access = await requirePortal("student", "/student/bookmarks");
  if (!access.ok) return null;
  const bookmarks = await getMyBookmarks();

  return (
    <>
      <PageHeader title="Bookmarks" description="Lessons you've saved to revisit." />
      {bookmarks.length === 0 ? (
        <EmptyState icon={Bookmark} title="No bookmarks yet" description="Use the Bookmark button on any lesson to save it here." />
      ) : (
        <ul className="divide-y rounded-xl border bg-card">
          {bookmarks.map((b) => (
            <li key={b.id}>
              <Link
                href={`/student/learn/${b.courseId}/${b.lessonId}`}
                className="flex flex-col gap-0.5 p-4 hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <span className="font-medium">{b.lessonTitle}</span>
                <span className="text-sm text-muted-foreground">{b.courseTitle}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
