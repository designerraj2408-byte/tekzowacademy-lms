import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { getEnrollmentState } from "@/features/learning/queries";
import { getCurrentUser } from "@/lib/auth/session";
import { cn } from "@/lib/utils";
import { enrollFreeAction } from "../actions";

const big = cn(buttonVariants({ size: "lg" }), "h-11 w-full");

/** Per-user enrol button for the (otherwise cached) course page. */
export async function EnrollCta({
  courseId,
  slug,
  isFree,
  hasPricing,
}: {
  courseId: string;
  slug: string;
  isFree: boolean;
  hasPricing: boolean;
}) {
  const user = await getCurrentUser();
  if (user) {
    const { enrolled } = await getEnrollmentState(courseId);
    if (enrolled) {
      return (
        <Link href={`/student/learn/${courseId}`} className={big}>
          Go to course
        </Link>
      );
    }
  }
  if (!hasPricing) {
    return (
      <p className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">Enrolment for this course opens soon.</p>
    );
  }
  if (isFree) {
    if (!user) {
      return (
        <Link href={`/login?next=${encodeURIComponent(`/courses/${slug}`)}`} className={big}>
          Log in to enrol for free
        </Link>
      );
    }
    return (
      <form action={enrollFreeAction}>
        <input type="hidden" name="courseId" value={courseId} />
        <button type="submit" className={big}>
          Enrol for free
        </button>
      </form>
    );
  }
  return (
    <Link href={`/checkout/${courseId}`} className={big}>
      Enroll now
    </Link>
  );
}

export function EnrollCtaFallback() {
  return <div className="h-11 animate-pulse rounded-lg bg-muted" aria-hidden="true" />;
}
