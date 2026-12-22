import { Star } from "lucide-react";
import { getEnrollmentState } from "@/features/learning/queries";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { RatingForm } from "./rating-form";

function Stars({ value }: { value: number }) {
  return (
    <span className="flex" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={n <= Math.round(value) ? "size-4 fill-amber-400 text-amber-400" : "size-4 text-muted-foreground/40"} aria-hidden="true" />
      ))}
    </span>
  );
}

/** Ratings summary, recent reviews, and (for enrolled students) the review form. */
export async function CourseReviews({ courseId, slug }: { courseId: string; slug: string }) {
  const supabase = await createClient();
  const [summary, reviews, user] = await Promise.all([
    supabase.rpc("get_course_rating_summary", { _course_id: courseId }),
    supabase.rpc("get_course_ratings", { _course_id: courseId, _limit: 10 }),
    getCurrentUser(),
  ]);
  const s = summary.data?.[0];
  let mine: { rating: number; body: string } | undefined;
  let canRate = false;
  if (user) {
    const [{ enrolled }, own] = await Promise.all([
      getEnrollmentState(courseId),
      supabase.from("course_ratings").select("rating, body").eq("course_id", courseId).eq("student_id", user.id).maybeSingle(),
    ]);
    canRate = enrolled || Boolean(own.data);
    mine = own.data ?? undefined;
  }
  const list = reviews.data ?? [];
  const dt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" });

  return (
    <div className="grid gap-4">
      {s && s.total > 0 ? (
        <div className="flex items-center gap-3">
          <span className="text-3xl font-bold">{Number(s.average).toFixed(1)}</span>
          <div>
            <Stars value={Number(s.average)} />
            <p className="text-xs text-muted-foreground">{s.total} {s.total === 1 ? "rating" : "ratings"}</p>
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">No ratings yet.</p>
      )}
      {canRate ? <RatingForm courseId={courseId} slug={slug} initial={mine} /> : null}
      {list.length ? (
        <ul className="grid gap-3">
          {list.map((r) => (
            <li key={r.id} className="rounded-xl border bg-card p-4">
              <div className="flex items-center justify-between gap-2">
                <Stars value={r.rating} />
                <span className="text-xs text-muted-foreground">{dt.format(new Date(r.created_at))}</span>
              </div>
              {r.body ? <p className="mt-2 text-sm whitespace-pre-line">{r.body}</p> : null}
              <p className="mt-2 text-xs font-medium text-muted-foreground">— {r.reviewer}</p>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
