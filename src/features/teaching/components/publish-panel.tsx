"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CircleAlert, CircleCheck, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { submitForReviewAction, withdrawFromReviewAction } from "../actions";

export function PublishPanel({ courseId, status, problems }: { courseId: string; status: string; problems: string[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const go = (fn: () => Promise<{ ok: boolean; error?: string }>, msg: string) =>
    start(async () => {
      setError(null);
      setDone(null);
      const r = await fn();
      if (r.ok) setDone(msg);
      else setError(r.error ?? "Something went wrong.");
      router.refresh();
    });

  return (
    <div className="grid gap-4">
      {problems.length ? (
        <ul className="grid gap-2">
          {problems.map((p) => (
            <li key={p} className="flex items-start gap-2 text-sm">
              <CircleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
              {p}
            </li>
          ))}
        </ul>
      ) : (
        <p className="flex items-center gap-2 text-sm text-success">
          <CircleCheck className="size-4" aria-hidden="true" />
          Everything needed for review is in place.
        </p>
      )}
      {status === "draft" ? (
        <Button type="button" className="h-10 w-fit px-5" disabled={pending || problems.length > 0} onClick={() => go(() => submitForReviewAction(courseId), "Submitted. An admin has been notified.")}>
          {pending ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
          Submit for review
        </Button>
      ) : status === "in_review" ? (
        <Button type="button" variant="outline" className="h-10 w-fit px-5" disabled={pending} onClick={() => go(() => withdrawFromReviewAction(courseId), "Withdrawn. The course is a draft again.")}>
          Withdraw from review
        </Button>
      ) : (
        <p className="text-sm text-muted-foreground">This course is {status}. Contact an admin to unpublish or archive it.</p>
      )}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {done ? (
        <p role="status" className="text-sm text-success">
          {done}
        </p>
      ) : null}
    </div>
  );
}
