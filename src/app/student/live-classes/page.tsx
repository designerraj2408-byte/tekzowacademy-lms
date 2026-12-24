import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { CalendarClock, CalendarPlus, CheckCircle2, Clock, ExternalLink, History, PlayCircle, Radio, UserCheck, UserRound, Video } from "lucide-react";
import { BannerPoints, PageBanner, PromoBanner, StatCard } from "@/components/layout/dashboard-parts";
import { LocalTime } from "@/components/states/local-time";
import { EmptyState, PageLoading } from "@/components/states/states";
import { buttonVariants } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { pathArt } from "@/features/marketing/format";
import { googleCalendarUrl } from "@/features/learning/calendar";
import { ClassCalendar } from "@/features/learning/components/class-calendar";
import { istDay } from "@/features/learning/streak";
import { listStudentLiveClasses } from "@/features/teaching/queries";
import { requirePortal } from "@/lib/auth/session";
import { requestNow } from "@/lib/time";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Live classes" };

const JOIN_WINDOW_MS = 15 * 60_000;
const PROVIDER: Record<string, string> = { google_meet: "Google Meet", zoom: "Zoom", teams: "Microsoft Teams", other: "Online meeting" };

type Row = Awaited<ReturnType<typeof listStudentLiveClasses>>[number];

export default function StudentLiveClassesPage({ searchParams }: PageProps<"/student/live-classes">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <LiveClassesSlot searchParams={searchParams} />
    </Suspense>
  );
}

async function LiveClassesSlot({ searchParams }: { searchParams: PageProps<"/student/live-classes">["searchParams"] }) {
  const sp = await searchParams;
  return <LiveClasses joinError={typeof sp.join === "string" ? sp.join : undefined} />;
}

function minutes(a: string, b: string) {
  return Math.max(0, Math.round((new Date(b).getTime() - new Date(a).getTime()) / 60_000));
}

function status(r: Row, now: number): { label: string; tone: string; joinable: boolean } {
  const start = new Date(r.starts_at).getTime();
  const end = new Date(r.ends_at).getTime();
  if (r.status === "cancelled") return { label: "Cancelled", tone: "bg-destructive/10 text-destructive", joinable: false };
  if (r.status === "completed" || end < now) return { label: "Ended", tone: "bg-muted text-muted-foreground", joinable: false };
  if (now >= start && now <= end) return { label: "Live now", tone: "bg-success/10 text-success", joinable: true };
  if (now >= start - JOIN_WINDOW_MS) return { label: "Starting soon", tone: "bg-warning/10 text-warning", joinable: true };
  return { label: "Scheduled", tone: "bg-accent text-brand-blue-deep", joinable: false };
}

function ClassCard({ r, now }: { r: Row; now: number }) {
  const s = status(r, now);
  const d = new Date(r.starts_at);
  return (
    <li className="surface hover-lift flex flex-col gap-4 p-3.5 sm:flex-row sm:items-center sm:pr-5">
      <div className="flex min-w-0 flex-1 gap-4">
        <span className="relative hidden aspect-[4/3] w-36 shrink-0 self-center overflow-hidden rounded-xl md:block">
          <Image src={pathArt(r.courses.title)} alt="" fill sizes="144px" className="object-cover object-[80%_center]" />
        </span>
        <span className="grid size-16 shrink-0 place-content-center self-start rounded-xl bg-accent text-center md:self-center" aria-hidden="true">
          <span className="text-2xl leading-none font-bold text-brand-blue">{d.toLocaleDateString("en-IN", { day: "numeric", timeZone: "Asia/Kolkata" })}</span>
          <span className="mt-1 text-xs font-medium text-brand-navy-deep">{d.toLocaleDateString("en-IN", { month: "short", timeZone: "Asia/Kolkata" })}</span>
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium", s.tone)}>
              {s.label === "Live now" ? <span className="size-1.5 animate-pulse rounded-full bg-success" aria-hidden="true" /> : null}
              {s.label}
            </span>
            <span className="text-xs text-muted-foreground">{PROVIDER[r.meeting_provider] ?? "Online meeting"}</span>
            {r.attended ? <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-xs font-medium text-success"><CheckCircle2 className="size-3" aria-hidden="true" />Attended</span> : null}
          </div>
          <p className="mt-1.5 font-bold text-brand-navy-deep">{r.title}</p>
          <p className="text-sm text-muted-foreground">{r.courses.title}</p>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5"><CalendarClock className="size-3.5" aria-hidden="true" /><LocalTime iso={r.starts_at} /></span>
            <span className="inline-flex items-center gap-1.5"><Clock className="size-3.5" aria-hidden="true" />{minutes(r.starts_at, r.ends_at)} min</span>
            {r.instructorName ? <span className="inline-flex items-center gap-1.5"><UserRound className="size-3.5" aria-hidden="true" />{r.instructorName}</span> : null}
          </div>
          {r.description ? <p className="mt-2 line-clamp-2 text-sm text-foreground/80">{r.description}</p> : null}
        </div>
      </div>
      <div className="shrink-0 sm:text-right">
        {s.joinable ? (
          <a href={`/student/live-classes/${r.id}/join`} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: s.label === "Live now" ? "brand" : "default" }), "w-full sm:w-auto")}>
            <Video aria-hidden="true" /> Join class <ExternalLink className="size-3.5 opacity-70" aria-hidden="true" />
          </a>
        ) : r.recording_url && s.label === "Ended" ? (
          <a href={r.recording_url} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: "outline" }), "w-full sm:w-auto")}>
            <PlayCircle aria-hidden="true" /> Watch recording
          </a>
        ) : s.label === "Scheduled" ? (
          <div className="grid gap-1.5">
            <a href={googleCalendarUrl({ title: r.title, course: r.courses.title, startsAt: r.starts_at, endsAt: r.ends_at })} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: "outline" }), "w-full sm:w-auto")}>
              <CalendarPlus aria-hidden="true" /> Add to calendar
            </a>
            <p className="text-center text-xs text-muted-foreground">Join opens 15 min before</p>
          </div>
        ) : null}
      </div>
    </li>
  );
}

async function LiveClasses({ joinError }: { joinError?: string }) {
  const access = await requirePortal("student", "/student/live-classes");
  if (!access.ok) return null;
  const rows = await listStudentLiveClasses();
  const now = requestNow();
  const upcoming = rows.filter((r) => new Date(r.ends_at).getTime() >= now);
  const past = rows.filter((r) => new Date(r.ends_at).getTime() < now).reverse().slice(0, 30);
  const liveNow = upcoming.filter((r) => r.status === "scheduled" && new Date(r.starts_at).getTime() <= now).length;

  const recorded = past.filter((r) => r.recording_url);
  const held = rows.filter((r) => r.status !== "cancelled" && new Date(r.ends_at).getTime() < now);
  const attendedCount = held.filter((r) => r.attended).length;
  const attendedHours = held.filter((r) => r.attended).reduce((m, r) => m + minutes(r.starts_at, r.ends_at), 0) / 60;
  const days: Record<string, string[]> = {};
  for (const r of rows) if (r.status !== "cancelled") (days[istDay(new Date(r.starts_at))] ??= []).push(r.title);

  return (
    <>
      <PageBanner
        crumb="Live Classes"
        title="Live"
        accent="Classes"
        description="Join interactive sessions with expert instructors. Learn, ask and grow in real time."
        art="/brand/art/student-wave.webp"
        aside={<BannerPoints items={["Interactive sessions", "Live Q&A", "Expert guidance", "Recordings when shared"]} />}
        stats={
          <>
            <StatCard label="Upcoming classes" value={upcoming.filter((r) => r.status === "scheduled").length} icon={CalendarClock} tone="blue" />
            <StatCard label="Past classes" value={held.length} icon={Video} tone="green" />
            <StatCard label="Live hours attended" value={attendedHours ? attendedHours.toFixed(1) : 0} icon={Clock} tone="purple" />
            <StatCard label="Attendance rate" value={held.length ? `${Math.round((attendedCount / held.length) * 100)}%` : null} icon={UserCheck} tone="amber" />
          </>
        }
      />
      {joinError ? (
        <div className="mb-6 rounded-xl border border-warning/30 bg-warning/5 px-4 py-3 text-sm text-warning" role="alert">
          {joinError === "closed" ? "That class isn't open right now. The Join button works from 15 minutes before the start until it ends." : "You can only join classes for courses you're enrolled in."}
        </div>
      ) : null}
      {liveNow ? (
        <div className="mb-6 flex items-center gap-3 rounded-xl border border-success/30 bg-success/5 px-4 py-3 text-sm text-success" role="status">
          <Radio className="size-4" aria-hidden="true" /> {liveNow === 1 ? "A class is live now." : `${liveNow} classes are live now.`} Join from the list below.
        </div>
      ) : null}
      {rows.length === 0 ? (
        <EmptyState art="live" icon={Video} title="No live classes yet" description="When your instructors schedule a class it will appear here, and you'll get a notification." />
      ) : (
        <div className="grid items-start gap-6 xl:grid-cols-[21rem_minmax(0,1fr)]">
        <ClassCalendar today={istDay(new Date(now))} days={days} />
        <Tabs defaultValue="upcoming" className="min-w-0">
          <TabsList className="mb-4 h-auto! flex-wrap justify-start gap-2 bg-transparent p-0 [&>button]:h-10 [&>button]:flex-none [&>button]:rounded-full [&>button]:border-border [&>button]:bg-card [&>button]:px-5 [&>button]:text-[#41507a] [&>button[data-active]]:border-brand-navy-deep [&>button[data-active]]:bg-brand-navy-deep [&>button[data-active]]:text-white">
            <TabsTrigger value="upcoming">Upcoming <span className="ml-1.5 text-xs tabular-nums opacity-70">({upcoming.length})</span></TabsTrigger>
            <TabsTrigger value="past">Past <span className="ml-1.5 text-xs tabular-nums opacity-70">({past.length})</span></TabsTrigger>
            <TabsTrigger value="recorded">Recorded <span className="ml-1.5 text-xs tabular-nums opacity-70">({recorded.length})</span></TabsTrigger>
          </TabsList>
          <TabsContent value="upcoming">
            {upcoming.length === 0 ? (
              <EmptyState art="live" icon={CalendarClock} title="Nothing scheduled right now" description="Check back soon, or watch your notifications." />
            ) : (
              <ul className="grid gap-3">{upcoming.map((r) => <ClassCard key={r.id} r={r} now={now} />)}</ul>
            )}
          </TabsContent>
          <TabsContent value="past">
            {past.length === 0 ? (
              <EmptyState icon={History} title="No past classes yet" />
            ) : (
              <>
                <ul className="grid gap-3">{past.map((r) => <ClassCard key={r.id} r={r} now={now} />)}</ul>
                <p className="mt-4 text-xs text-muted-foreground">When your instructor shares a recording, a Watch recording button appears on the class.</p>
              </>
            )}
          </TabsContent>
          <TabsContent value="recorded">
            {recorded.length === 0 ? (
              <EmptyState icon={PlayCircle} title="No recordings yet" description="Recordings appear here when your instructor shares them." />
            ) : (
              <ul className="grid gap-3">{recorded.map((r) => <ClassCard key={r.id} r={r} now={now} />)}</ul>
            )}
          </TabsContent>
        </Tabs>
        </div>
      )}
      <PromoBanner title="Can't attend live?" text="When your instructor shares a recording, you can watch it here anytime." art="/brand/art/instructor.webp" />
    </>
  );
}
