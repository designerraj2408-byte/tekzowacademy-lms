"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, CalendarClock, Mic, Users, Video } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { providerLabel } from "../format";
import type { PublicClass } from "../queries";

type Status = "live" | "soon" | "upcoming";

function statusOf(c: PublicClass, now: number): Status {
  const s = Date.parse(c.starts_at), e = Date.parse(c.ends_at);
  if (now >= s && now < e) return "live";
  if (s - now <= 60 * 60 * 1000) return "soon";
  return "upcoming";
}

const STATUS: Record<Status, { label: string; cls: string }> = {
  live: { label: "Live now", cls: "bg-rose-500 text-white" },
  soon: { label: "Starting soon", cls: "bg-amber-400 text-brand-navy" },
  upcoming: { label: "Upcoming", cls: "bg-white/15 text-white" },
};

const fmt = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }).format(new Date(iso));

/** Live-class preview for the public site. Never shows meeting links. */
export function LiveClassPreview({ classes }: { classes: PublicClass[] }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, []);
  const next = classes[0];
  const status = next && now ? statusOf(next, now) : "upcoming";

  return (
    <div className="flex flex-col overflow-hidden rounded-xl bg-gradient-to-br from-brand-navy to-brand-navy-deep text-white shadow-elevated">
      <div className="relative aspect-[16/9]">
        <Image src="/brand/home/live-class.webp" alt="" fill sizes="(min-width: 1024px) 34vw, 100vw" className="object-cover opacity-80" />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-navy via-brand-navy/20 to-transparent" />
        <span className={cn("absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold", next ? STATUS[status].cls : "bg-white/15 text-white")}>
          {status === "live" ? <span className="size-1.5 animate-pulse rounded-full bg-white" aria-hidden="true" /> : null}
          {next ? STATUS[status].label : "Live classroom"}
        </span>
        <div className="absolute right-3 bottom-3 flex gap-1.5" aria-hidden="true">
          <span className="grid size-8 place-items-center rounded-full bg-white/15 backdrop-blur"><Mic className="size-4" /></span>
          <span className="grid size-8 place-items-center rounded-full bg-white/15 backdrop-blur"><Video className="size-4" /></span>
          <span className="grid size-8 place-items-center rounded-full bg-rose-500"><Users className="size-4" /></span>
        </div>
      </div>
      <div className="flex flex-1 flex-col p-6">
        <p className="text-xs font-semibold tracking-[0.12em] text-brand-cyan uppercase">Upcoming schedule</p>
        {classes.length ? (
          <ul className="mt-4 grid gap-3">
            {classes.map((c) => (
              <li key={c.id} className="rounded-lg border border-white/10 bg-white/[0.05] p-3">
                <p className="line-clamp-1 text-sm font-semibold">{c.title}</p>
                <p className="mt-0.5 line-clamp-1 text-xs text-white/60">{c.course_title} · {c.instructor_name}</p>
                <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-white/80">
                  <CalendarClock className="size-3.5 text-brand-cyan" aria-hidden="true" />
                  {fmt(c.starts_at)} IST · {providerLabel(c.meeting_provider)}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm leading-relaxed text-white/65">
            No public sessions are scheduled right now. Enrolled students see every class for their courses on their dashboard.
          </p>
        )}
        <Link href="/student/live-classes" className={cn(buttonVariants({ size: "lg" }), "shine mt-6 bg-brand-cyan text-brand-navy hover:bg-brand-cyan/90")}>
          Join Live Class <ArrowRight aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
