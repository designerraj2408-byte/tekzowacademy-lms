"use client";

import { useRef } from "react";
import { ArrowLeft, ArrowRight, Quote } from "lucide-react";
import { initialsOf } from "../format";
import type { Testimonial } from "../queries";
import { HomeHeading } from "./home-heading";

/** Learner quotes in a row that scrolls with the arrows, a swipe or the keyboard. */
export function StoryCarousel({ items }: { items: Testimonial[] }) {
  const track = useRef<HTMLUListElement>(null);
  const move = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const step = (el.firstElementChild as HTMLElement | null)?.offsetWidth ?? el.clientWidth;
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 8;
    const atStart = el.scrollLeft <= 8;
    const left = dir === 1 ? (atEnd ? 0 : el.scrollLeft + step + 20) : atStart ? el.scrollWidth : el.scrollLeft - step - 20;
    el.scrollTo({ left, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  return (
    <>
      <div className="flex items-end justify-between gap-4">
        <HomeHeading id="stories-title" eyebrow="Student success stories" title="What Our Learners Say" />
        <div className="flex shrink-0 gap-2.5">
          <button type="button" onClick={() => move(-1)} aria-label="Previous stories" className="grid size-11 place-items-center rounded-full border bg-white text-brand-navy-deep shadow-card transition-colors hover:border-brand-blue hover:text-brand-blue">
            <ArrowLeft className="size-4.5" aria-hidden="true" />
          </button>
          <button type="button" onClick={() => move(1)} aria-label="Next stories" className="grid size-11 place-items-center rounded-full border border-brand-blue bg-white text-brand-blue shadow-card transition-colors hover:bg-brand-blue hover:text-white">
            <ArrowRight className="size-4.5" aria-hidden="true" />
          </button>
        </div>
      </div>
      <ul ref={track} tabIndex={0} aria-label="Learner stories" className="mt-5 flex snap-x snap-mandatory gap-5 overflow-x-auto pb-3 [scrollbar-width:none] focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none">
        {items.map((t) => (
          <li key={t.id} className="surface flex w-full shrink-0 snap-start gap-4 p-4 sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)]">
            <span className="grid h-28 w-20 shrink-0 place-items-center rounded-2xl bg-gradient-to-b from-[#e3f0ff] to-[#c4dfff] text-xl font-bold text-brand-blue-deep" aria-hidden="true">{initialsOf(t.name)}</span>
            <div className="flex min-w-0 flex-1 flex-col">
              <blockquote className="text-[0.8125rem] leading-relaxed text-[#2b3a63]">
                <Quote className="mr-1 inline size-4 rotate-180 fill-brand-blue align-[-1px] text-brand-blue" aria-hidden="true" />
                {t.quote}
              </blockquote>
              <div className="mt-auto flex items-end justify-between gap-3 pt-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-brand-navy-deep">{t.name}</p>
                  <p className="text-xs text-muted-foreground">{t.course_title || t.role}</p>
                </div>
                {t.outcome ? <span className="shrink-0 rounded-full bg-success/12 px-3 py-1 text-xs font-semibold text-success">{t.outcome}</span> : null}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
