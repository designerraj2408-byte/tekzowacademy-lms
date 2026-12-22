import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, ExternalLink, Lock } from "lucide-react";
import { FocusMode } from "@/components/layout/focus-mode";
import { z } from "zod";
import { buttonVariants } from "@/components/ui/button";
import { PageLoading } from "@/components/states/states";
import { toParagraphs } from "@/features/learning/content";
import { CurriculumNav } from "@/features/learning/components/curriculum-nav";
import { LessonActions, LessonVideo } from "@/features/learning/components/lesson-actions";
import type { WatchSnapshot } from "@/features/learning/watch-store";
import { LessonTabs } from "@/features/learning/components/lesson-tabs";
import { getPlayerData } from "@/features/learning/queries";
import { getLessonAssessments } from "@/features/assessments/queries";
import { requirePortal } from "@/lib/auth/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Learn" };

type Params = PageProps<"/student/learn/[courseId]/[lessonId]">["params"];

export default function LessonPage({ params }: PageProps<"/student/learn/[courseId]/[lessonId]">) {
  return (
    <Suspense fallback={<PageLoading label="Loading lesson…" />}>
      <LessonPlayer params={params} />
    </Suspense>
  );
}

async function LessonPlayer({ params }: { params: Params }) {
  const { courseId, lessonId } = await params;
  if (!z.uuid().safeParse(courseId).success || !z.uuid().safeParse(lessonId).success) notFound();

  const access = await requirePortal("student", `/student/learn/${courseId}/${lessonId}`);
  if (!access.ok) return null;

  const [data, assessments] = await Promise.all([getPlayerData(courseId, lessonId), getLessonAssessments(lessonId)]);
  if (!data) return <NoAccess courseId={courseId} />;

  const { course, lesson } = data;
  const canTrack = data.isEnrolled; // previews don't record progress
  const completed = data.lessonProgress?.status === "completed";
  const watch =
    data.lesson.type === "video" && data.lesson.video
      ? {
          watchedSeconds: data.lessonProgress?.watched_seconds ?? 0,
          durationSeconds: data.lessonProgress?.video_duration_seconds ?? null,
          maxPositionSeconds: data.lessonProgress?.max_position_seconds ?? 0,
          canComplete:
            (data.lessonProgress?.video_duration_seconds ?? 0) > 0 &&
            (data.lessonProgress?.watched_seconds ?? 0) >= Math.ceil((data.lessonProgress?.video_duration_seconds ?? 0) * 0.9),
        }
      : undefined;

  const sectionTitle = data.sections.find((sec) => sec.lessons.some((l) => l.lesson_id === lessonId))?.title;
  const curriculum = (
    <CurriculumNav courseId={courseId} sections={data.sections} progress={data.progress} currentLessonId={lessonId} />
  );

  return (
    <div>
      <FocusMode />
      {/* Player header */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href={data.isEnrolled ? "/student/courses" : `/courses/${course.slug}`}
            aria-label={data.isEnrolled ? "Back to my learning" : "Back to course"}
            className={cn(buttonVariants({ variant: "outline", size: "icon" }), "shrink-0")}
          >
            <ArrowLeft aria-hidden="true" />
          </Link>
          <div className="min-w-0">
            <p className="truncate text-xs text-muted-foreground">{sectionTitle ?? "Course"}</p>
            <p className="truncate text-sm font-semibold text-foreground">{course.title}</p>
          </div>
        </div>
        {canTrack ? (
          <div className="flex items-center gap-3">
            <ProgressRing percent={data.courseProgress.percent} />
            <div className="text-xs leading-tight">
              <p className="font-semibold text-foreground">{data.courseProgress.percent}% complete</p>
              <p className="text-muted-foreground">{data.courseProgress.completed} of {data.courseProgress.total} lessons</p>
            </div>
          </div>
        ) : null}
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid min-w-0 content-start gap-5">
          <LessonBody data={data} watch={watch} completed={completed} />

          <div className="surface grid gap-5 p-5 sm:p-6">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                {lesson.isPreview && !data.isEnrolled ? <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-medium text-brand-blue-deep">Free preview</span> : null}
                {completed ? <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2.5 py-0.5 text-xs font-medium text-success"><CheckCircle2 className="size-3.5" aria-hidden="true" />Completed</span> : null}
              </div>
              <h1 className="mt-2 text-xl font-semibold text-foreground sm:text-2xl">{lesson.title}</h1>
            </div>
            <LessonActions
              key={lessonId}
              courseId={courseId}
              lessonId={lessonId}
              completed={completed}
              bookmarked={data.bookmarked}
              canTrack={canTrack}
              prev={data.prev}
              next={data.next}
              watch={watch}
            />
          </div>

          <LessonTabs
            key={`tabs-${lessonId}`}
            lessonId={lessonId}
            canTrack={canTrack}
            note={data.note}
            noteUpdatedAt={data.noteUpdatedAt}
            resources={data.resources}
            assessments={assessments}
          />
        </div>

        <aside aria-label="Course content" className="min-w-0">
          <div className="surface overflow-hidden xl:sticky xl:top-24">
            <details open className="group/curr">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 border-b px-4 py-3.5 xl:pointer-events-none xl:cursor-default">
                <span className="text-sm font-semibold text-foreground">Course content</span>
                <span className="text-xs text-muted-foreground tabular-nums">{data.courseProgress.completed}/{data.courseProgress.total} done</span>
              </summary>
              <div className="max-h-[60vh] overflow-y-auto xl:max-h-[calc(100dvh-11rem)]">{curriculum}</div>
            </details>
          </div>
        </aside>
      </div>
    </div>
  );
}

function ProgressRing({ percent }: { percent: number }) {
  const r = 16;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 40 40" className="size-10 -rotate-90" aria-hidden="true">
      <circle cx="20" cy="20" r={r} fill="none" stroke="var(--muted)" strokeWidth="4" />
      <circle cx="20" cy="20" r={r} fill="none" stroke={percent >= 100 ? "var(--success)" : "var(--brand-blue-deep)"} strokeWidth="4" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (c * percent) / 100} className="transition-[stroke-dashoffset] duration-700" />
    </svg>
  );
}

function LessonBody({
  data,
  watch,
  completed,
}: {
  data: NonNullable<Awaited<ReturnType<typeof getPlayerData>>>;
  watch: WatchSnapshot | undefined;
  completed: boolean;
}) {
  const { lesson } = data;
  const content = lesson.content;

  if (lesson.type === "video") {
    return (
      <div className="grid gap-4">
        {lesson.video ? (
          <LessonVideo
            key={lesson.id}
            lessonId={lesson.id}
            videoId={lesson.video.id}
            title={lesson.title}
            startAt={data.isEnrolled ? (data.lessonProgress?.last_position_seconds ?? 0) : 0}
            initial={watch ?? { watchedSeconds: 0, durationSeconds: null, maxPositionSeconds: 0, canComplete: false }}
            completed={completed || !data.isEnrolled}
            track={data.isEnrolled}
          />
        ) : (
          <div className="grid aspect-video place-items-center rounded-xl bg-brand-navy text-sm text-white/70">
            The video for this lesson isn&rsquo;t available yet.
          </div>
        )}
        {content.kind === "video" && content.summary ? <Prose text={content.summary} /> : null}
      </div>
    );
  }
  if (content.kind === "article") {
    return content.body ? <Prose text={content.body} /> : <p className="text-sm text-muted-foreground">No content yet.</p>;
  }
  if (content.kind === "embed" && content.url) {
    return (
      <a href={content.url} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants(), "h-10 w-fit px-4")}>
        Open lesson material
        <ExternalLink aria-hidden="true" />
      </a>
    );
  }
  return (
    <p className="rounded-lg bg-muted p-4 text-sm text-muted-foreground">
      {lesson.type === "quiz" || lesson.type === "assignment"
        ? "Quizzes and assignments open here once assessments are enabled."
        : lesson.type === "live_class"
          ? "Live class details will appear in Live Classes."
          : "This lesson's materials are in the Resources tab below."}
    </p>
  );
}

function Prose({ text }: { text: string }) {
  return (
    <div className="surface grid gap-4 p-5 text-[0.9375rem] leading-relaxed text-foreground/90 sm:p-6">
      {toParagraphs(text).map((p, i) => (
        <p key={i} className="whitespace-pre-line">
          {p}
        </p>
      ))}
    </div>
  );
}

function NoAccess({ courseId }: { courseId: string }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-muted">
        <Lock className="size-6 text-muted-foreground" aria-hidden="true" />
      </span>
      <h1 className="mt-4 text-xl font-semibold">This lesson is locked</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Enrol in the course to open this lesson, or check that the link is correct.
      </p>
      <Link href={`/student/learn/${courseId}`} className={cn(buttonVariants(), "mt-6")}>
        Go to course
      </Link>
    </div>
  );
}
