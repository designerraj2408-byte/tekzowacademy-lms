"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const SUGGESTIONS = ["React", "Python", "Digital Marketing", "Figma", "Blender", "Cyber Security"];

/** Header search: opens a dialog and sends the query to the course catalogue. */
export function SiteSearch() {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="ghost" size="icon" aria-label="Search courses" />}>
        <Search aria-hidden="true" />
      </DialogTrigger>
      <DialogContent className="top-24 translate-y-0 gap-4 sm:max-w-xl">
        <DialogTitle>Search courses</DialogTitle>
        <form action="/courses" method="get" role="search" className="flex gap-2" onSubmit={() => setOpen(false)}>
          <label htmlFor="site-search" className="sr-only">Search by course, skill or keyword</label>
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input id="site-search" name="q" type="search" autoFocus maxLength={80} placeholder="Course, skill or keyword" className="h-11 w-full rounded-lg border bg-white pr-3 pl-9 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30" />
          </div>
          <Button type="submit" size="lg" className="h-11">Search</Button>
        </form>
        <div className="flex flex-wrap gap-2">
          <span className="text-xs text-muted-foreground">Popular:</span>
          {SUGGESTIONS.map((s) => (
            <a key={s} href={`/courses?q=${encodeURIComponent(s)}`} onClick={() => setOpen(false)} className="rounded-full border px-2.5 py-0.5 text-xs text-muted-foreground transition-colors hover:border-brand-blue hover:text-brand-blue">
              {s}
            </a>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
