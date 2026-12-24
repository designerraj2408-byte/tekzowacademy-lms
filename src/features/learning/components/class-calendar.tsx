"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { monthGrid, shiftMonth } from "../calendar";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Month view with a dot on every day that has a class. Days are IST (YYYY-MM-DD). */
export function ClassCalendar({ today, days }: { today: string; days: Record<string, string[]> }) {
  const [month, setMonth] = useState(today.slice(0, 7));
  const [picked, setPicked] = useState<string | null>(null);
  const label = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`));
  const titles = picked ? days[picked] ?? [] : [];
  const move = (n: number) => {
    setMonth(shiftMonth(month, n));
    setPicked(null);
  };
  return (
    <section aria-label="Class calendar" className="surface p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-bold text-brand-navy-deep" aria-live="polite">{label}</h2>
        <div className="flex gap-1.5">
          <button type="button" aria-label="Previous month" onClick={() => move(-1)} className="grid size-9 place-items-center rounded-full bg-accent text-brand-blue hover:bg-brand-blue hover:text-white"><ChevronLeft className="size-4" aria-hidden="true" /></button>
          <button type="button" aria-label="Next month" onClick={() => move(1)} className="grid size-9 place-items-center rounded-full bg-accent text-brand-blue hover:bg-brand-blue hover:text-white"><ChevronRight className="size-4" aria-hidden="true" /></button>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-7 gap-y-1 text-center">
        {WEEKDAYS.map((d) => <span key={d} className="pb-1 text-[11px] font-medium text-muted-foreground">{d}</span>)}
        {monthGrid(month).map((d) => {
          const n = days[d.date]?.length ?? 0;
          return (
            <button
              key={d.date}
              type="button"
              disabled={!n}
              aria-pressed={n ? picked === d.date : undefined}
              aria-label={n ? `${d.day}: ${n} ${n === 1 ? "class" : "classes"}` : undefined}
              onClick={() => setPicked(d.date)}
              className={cn(
                "relative mx-auto grid size-9 place-items-center rounded-full text-sm tabular-nums",
                d.inMonth ? "text-brand-navy-deep" : "text-muted-foreground/50",
                n && "font-semibold hover:bg-accent",
                d.date === today && "bg-brand-blue text-white hover:bg-brand-blue",
                picked === d.date && d.date !== today && "bg-accent",
              )}
            >
              {d.day}
              {n ? <span className={cn("absolute bottom-1 size-1 rounded-full", d.date === today ? "bg-white" : "bg-brand-blue")} aria-hidden="true" /> : null}
            </button>
          );
        })}
      </div>
      {titles.length ? (
        <ul className="mt-3 grid gap-1.5 border-t pt-3 text-sm" aria-live="polite">
          {titles.map((t, i) => <li key={i} className="flex gap-2 text-brand-navy-deep"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-brand-blue" aria-hidden="true" />{t}</li>)}
        </ul>
      ) : null}
    </section>
  );
}
