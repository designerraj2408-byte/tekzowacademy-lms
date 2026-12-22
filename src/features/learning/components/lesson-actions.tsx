"use client";

import Link from "next/link";
import { useCallback, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, BookmarkCheck, CheckCircle2, ChevronLeft, ChevronRight, Circle } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { setBookmarkAction, setLessonCompletedAction, updateProgressAction } from "../actions";
import { setWatchState, useWatchState, watchedPercent, type WatchSnapshot } from "../watch-store";
import { YouTubePlayer } from "./youtube-player";

type Nav = { lesson_id: string; lesson_title: string } | null;

export function LessonVideo({
  lessonId,
  videoId,
  title,
  startAt,
  initial,
  completed,
  track,
}: {
  lessonId: string;
  videoId: string;
  title: string;
  startAt: number;
  initial: WatchSnapshot;
  completed: boolean;
  /** False for free previews: nothing is recorded. */
  track: boolean;
}) {
  const state = useWatchState(lessonId, initial);
  const inFlight = useRef(false);
  const onProgress = useCallback(
    (position: number, duration: number) => {
      if (!track || inFlight.current) return;
      inFlight.current = true;
      void updateProgressAction({ lessonId, positionSeconds: position, durationSeconds: duration })
        .then((r) => {
          if (r.ok) setWatchState(lessonId, r.state);
        })
        .finally(() => {
          inFlight.current = false;
        });
    },
    [lessonId, track],
  );
  return (
    <YouTubePlayer
      videoId={videoId}
      title={title}
      startAt={startAt}
      maxAllowedStart={initial.maxPositionSeconds}
      locked={!completed && !state.canComplete}
      onProgress={onProgress}
    />
  );
}

/** Progress toward the 90% needed before a video lesson can be completed. */
function WatchMeter({ lessonId, initial }: { lessonId: string; initial: WatchSnapshot }) {
  const state = useWatchState(lessonId, initial);
  const pct = watchedPercent(state);
  return (
    <div className="grid w-full max-w-sm gap-1.5" role="status" aria-live="polite">
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>Watched {pct}%</span>
        <span>{state.durationSeconds ? "Complete unlocks at 90%" : "Play the video to start"}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
        <div className="h-full rounded-full bg-brand-blue-deep transition-[width]" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function LessonActions({
  courseId,
  lessonId,
  completed,
  bookmarked,
  canTrack,
  prev,
  next,
  watch,
}: {
  courseId: string;
  lessonId: string;
  completed: boolean;
  bookmarked: boolean;
  canTrack: boolean;
  prev: Nav;
  next: Nav;
  /** Present for video lessons: completion waits for 90% watched. */
  watch?: WatchSnapshot;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [isDone, setDone] = useState(completed);
  const [isMarked, setMarked] = useState(bookmarked);
  const [error, setError] = useState<string | null>(null);
  const watchState = useWatchState(lessonId, watch ?? { watchedSeconds: 0, durationSeconds: null, maxPositionSeconds: 0, canComplete: true });
  const unlocked = !watch || isDone || watchState.canComplete;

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
            {unlocked ? (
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
            ) : watch ? (
              <WatchMeter lessonId={lessonId} initial={watch} />
            ) : null}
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
