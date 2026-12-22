"use client";

import { useActionState, useState } from "react";
import { Star } from "lucide-react";
import { FormFooter, SaveButton } from "@/features/teaching/components/form-kit";
import { IDLE } from "@/features/teaching/schemas";
import { cn } from "@/lib/utils";
import { rateCourseAction } from "../actions";

export function RatingForm({ courseId, slug, initial }: { courseId: string; slug: string; initial?: { rating: number; body: string } }) {
  const [state, action] = useActionState(rateCourseAction, IDLE);
  const [rating, setRating] = useState(initial?.rating ?? 0);
  return (
    <form action={action} className="grid gap-3 rounded-xl border bg-card p-5">
      <input type="hidden" name="courseId" value={courseId} />
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="rating" value={rating || ""} />
      <fieldset>
        <legend className="text-sm font-semibold">{initial ? "Update your review" : "Rate this course"}</legend>
        <div className="mt-2 flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" onClick={() => setRating(n)} aria-label={`${n} star${n > 1 ? "s" : ""}`} aria-pressed={rating === n} className="rounded p-0.5 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
              <Star className={cn("size-6", n <= rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground")} aria-hidden="true" />
            </button>
          ))}
        </div>
      </fieldset>
      <label className="grid gap-1.5 text-sm font-medium">
        Your review (optional)
        <textarea name="body" rows={3} maxLength={2000} defaultValue={initial?.body} className="rounded-lg border bg-white px-3 py-2 text-sm font-normal outline-none focus-visible:ring-3 focus-visible:ring-ring/50" />
      </label>
      <FormFooter state={state}>
        <SaveButton className="h-9">Submit review</SaveButton>
      </FormFooter>
    </form>
  );
}
