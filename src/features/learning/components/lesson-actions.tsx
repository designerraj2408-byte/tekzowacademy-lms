"use client";

import Link from "next/link";
import { useCallback, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, BookmarkCheck, CheckCircle2, ChevronLeft, ChevronRight, Circle } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { setBookmarkAction, setLessonCompletedAction, updateProgressAction } from "../actions";
import { YouTubePlayer } from "./youtube-player";

type Nav = { lesson_id: string; lesson_title: string } | null;

export function LessonVideo({
  lessonId,
  videoId,
  title,
  startAt,
}: {
  lessonId: string;
  videoId: string;
  title: string;
  startAt: number;
}) {
  const router = useRouter();
  const lastSent = useRef(0);
  const onProgress = useCallback(
    (position: number, completed: boolean) => {
      if (!completed && Math.abs(position - lastSent.current) < 5) return;
      lastSent.current = position;
      void updateProgressAction({ lessonId, positionSeconds: position, completed }).then((r) => {
        if (r.ok && completed) router.refresh();
      });
    },
    [lessonId, router],
  );
  return <YouTubePlayer videoId={videoId} title={title} startAt={startAt} onProgress={onProgress} />;
}

export function LessonActions({
  courseId,
  lessonId,
  completed,
  bookmarked,
  canTrack,
  prev,
  next,
}: {
  courseId: string;
  lessonId: string;
  completed: boolean;
  bookmarked: boolean;
  canTrack: boolean;
  prev: Nav;
  next: Nav;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [isDone, setDone] = useState(completed);
  const [isMarked, setMarked] = useState(bookmarked);
  const [error, setError] = useState<string | null>(null);

  const toggleComplete = () =>
    startTransition(async () => {
      setError(null);
      const target = !isDone;
      setDone(target);
      const r = await setLessonCompletedAction({ courseId, lessonId, completed: target });
      if (!r.ok) {
        setDone(!target);
        setError(r.error);
      } else {
        router.refresh();
      }
    });

  const toggleBookmark = () =>
    startTransition(async () => {
      setError(null);
      const target = !isMarked;
      setMarked(target);
      const r = await setBookmarkAction({ lessonId, bookmarked: target });
      if (!r.ok) {
        setMarked(!target);
        setError(r.error);
      }
    });

  const navClass = cn(buttonVariants({ variant: "outline" }), "h-9 max-w-[45%] min-w-0");

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {canTrack ? (
          <>
            <Button
              type="button"
              onClick={toggleComplete}
              disabled={pending}
              variant={isDone ? "secondary" : "default"}
              className="h-9 px-3"
              aria-pressed={isDone}
            >
              {isDone ? <CheckCircle2 className="text-success" aria-hidden="true" /> : <Circle aria-hidden="true" />}
              {isDone ? "Completed" : "Mark as complete"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={toggleBookmark}
              disabled={pending}
              className="h-9 px-3"
              aria-pressed={isMarked}
            >
              {isMarked ? <BookmarkCheck className="text-brand-blue-deep" aria-hidden="true" /> : <Bookmark aria-hidden="true" />}
              {isMarked ? "Bookmarked" : "Bookmark"}
            </Button>
          </>
        ) : null}
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <div className="flex items-center justify-between gap-2 border-t pt-4">
        {prev ? (
          <Link href={`/student/learn/${courseId}/${prev.lesson_id}`} className={navClass}>
            <ChevronLeft aria-hidden="true" />
            <span className="truncate">{prev.lesson_title}</span>
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link href={`/student/learn/${courseId}/${next.lesson_id}`} className={cn(navClass, "ml-auto")}>
            <span className="truncate">{next.lesson_title}</span>
            <ChevronRight aria-hidden="true" />
          </Link>
        ) : null}
      </div>
    </div>
  );
}
