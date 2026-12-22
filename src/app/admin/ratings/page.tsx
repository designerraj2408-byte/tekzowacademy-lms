import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/dashboard-parts";
import { EmptyState, PageLoading } from "@/components/states/states";
import { Pill } from "@/features/admin/components/admin-parts";
import { InlineAction } from "@/features/admin/components/inline-action";
import { setRatingHiddenAction } from "@/features/community/actions";
import { requirePortal } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Student ratings" };

export default function RatingsPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <Ratings />
    </Suspense>
  );
}

async function Ratings() {
  const access = await requirePortal("admin", "/admin/ratings");
  if (!access.ok) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("course_ratings")
    .select("id, rating, body, is_hidden, created_at, courses(title), profiles(full_name)")
    .order("created_at", { ascending: false })
    .limit(200);
  const dt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" });
  return (
    <>
      <PageHeader title="Student ratings" description="Reviews students leave on course pages. Hide anything inappropriate." />
      {!data?.length ? (
        <EmptyState title="No ratings yet" />
      ) : (
        <ul className="grid gap-3">
          {data.map((r) => (
            <li key={r.id} className="flex flex-wrap items-start justify-between gap-3 rounded-xl border bg-card p-4">
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-semibold">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span>
                  <span className="text-muted-foreground">{r.courses?.title} · {r.profiles?.full_name || "Learner"} · {dt.format(new Date(r.created_at))}</span>
                  {r.is_hidden ? <Pill>Hidden</Pill> : null}
                </p>
                {r.body ? <p className="mt-1 text-sm whitespace-pre-line">{r.body}</p> : null}
              </div>
              <InlineAction action={setRatingHiddenAction} fields={{ ratingId: r.id, hidden: r.is_hidden ? "0" : "1" }} label={r.is_hidden ? "Show" : "Hide"} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
