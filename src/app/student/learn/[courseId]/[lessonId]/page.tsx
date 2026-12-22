import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, Lock } from "lucide-react";
import { z } from "zod";
import { buttonVariants } from "@/components/ui/button";
import { PageLoading } from "@/components/states/states";
import { toParagraphs } from "@/features/learning/content";
import { CurriculumNav, ProgressBar } from "@/features/learning/components/curriculum-nav";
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

  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <Link
            href={data.isEnrolled ? "/student/courses" : `/courses/${course.slug}`}
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            {data.isEnrolled ? "My courses" : "Back to course"}
          </Link>
          <p className="mt-1 truncate text-sm font-medium text-muted-foreground">{course.title}</p>
        </div>
        {canTrack ? (
          <div className="w-full max-w-xs">
            <ProgressBar percent={data.courseProgress.percent} label="Course progress" />
          </div>
        ) : null}
      </div>

      <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="order-2 lg:order-1">
          <details open className="group lg:pointer-events-none">
            <summary className="mb-3 cursor-pointer list-none text-sm font-semibold lg:cursor-default">
              Course content
              <span className="ml-1 text-xs font-normal text-muted-foreground">
                ({data.courseProgress.completed}/{data.courseProgress.total} required done)
              </span>
            </summary>
            <div className="lg:pointer-events-auto lg:max-h-[calc(100dvh-12rem)] lg:overflow-y-auto">
              <CurriculumNav
                courseId={courseId}
                sections={data.sections}
                progress={data.progress}
                currentLessonId={lessonId}
              />
            </div>
          </details>
        </aside>

        <div className="order-1 grid min-w-0 content-start gap-5 lg:order-2">
          <div>
            {lesson.isPreview && !data.isEnrolled ? (
              <span className="mb-2 inline-block rounded-md bg-accent px-2 py-0.5 text-xs font-medium">Free preview</span>
            ) : null}
            <h1 className="text-2xl font-semibold tracking-tight">{lesson.title}</h1>
          </div>

          <LessonBody data={data} watch={watch} completed={completed} />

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
      </div>
    </div>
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
          <div className="grid aspect-video place-items-center rounded-xl bg-muted text-sm text-muted-foreground">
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
    <div className="grid max-w-3xl gap-3 rounded-xl border bg-card p-5 text-[15px] leading-relaxed">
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
