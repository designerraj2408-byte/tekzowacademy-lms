"use client";

import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { Download, ExternalLink, FileText, Link2, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getResourceUrlAction, saveNoteAction } from "../actions";
import type { PlayerData } from "../queries";
import { DiscussionPanel } from "@/features/community/components/discussion-panel";

type Tab = "notes" | "resources" | "assignments" | "discussion";
const TABS: { id: Tab; label: string }[] = [
  { id: "notes", label: "Notes" },
  { id: "resources", label: "Resources" },
  { id: "assignments", label: "Assignments & quizzes" },
  { id: "discussion", label: "Discussion" },
];

export function LessonTabs({
  lessonId,
  canTrack,
  note,
  noteUpdatedAt,
  resources,
  assessments,
}: {
  assessments: { assignments: { id: string; title: string }[]; quizzes: { id: string; title: string }[] };
  lessonId: string;
  canTrack: boolean;
  note: string;
  noteUpdatedAt: string | null;
  resources: PlayerData["resources"];
}) {
  const [tab, setTab] = useState<Tab>("notes");
  const base = useId();

  return (
    <div className="surface">
      <div role="tablist" aria-label="Lesson tools" className="flex gap-1 overflow-x-auto border-b px-3">
        {TABS.map((t) => (
          <button
            key={t.id}
            id={`${base}-${t.id}-tab`}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            aria-controls={`${base}-${t.id}-panel`}
            onClick={() => setTab(t.id)}
            className={cn(
              "-mb-px border-b-2 px-3 py-3.5 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none",
              tab === t.id ? "border-brand-navy text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
            {t.id === "resources" && resources.length ? (
              <span className="ml-1.5 rounded-full bg-muted px-1.5 text-xs">{resources.length}</span>
            ) : null}
          </button>
        ))}
      </div>
      <div id={`${base}-${tab}-panel`} role="tabpanel" aria-labelledby={`${base}-${tab}-tab`} className="p-5 sm:p-6">
        {tab === "notes" ? (
          canTrack ? (
            <NotesPanel key={lessonId} lessonId={lessonId} initial={note} initialSavedAt={noteUpdatedAt} />
          ) : (
            <p className="text-sm text-muted-foreground">Enrol in this course to take notes.</p>
          )
        ) : null}
        {tab === "resources" ? <ResourcesPanel resources={resources} /> : null}
        {tab === "assignments" ? <AssessmentsPanel assessments={assessments} /> : null}
        {tab === "discussion" ? (
          canTrack ? (
            <DiscussionPanel lessonId={lessonId} />
          ) : (
            <p className="text-sm text-muted-foreground">Enrol in this course to join the discussion.</p>
          )
        ) : null}
      </div>
    </div>
  );
}

function NotesPanel({ lessonId, initial, initialSavedAt }: { lessonId: string; initial: string; initialSavedAt: string | null }) {
  const [value, setValue] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [savedAt, setSavedAt] = useState(initialSavedAt);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const dirty = value !== saved;
  const id = useId();

  const save = () =>
    startTransition(async () => {
      setError(null);
      const r = await saveNoteAction({ lessonId, body: value });
      if (r.ok) {
        setSaved(value);
        setSavedAt(r.savedAt ?? new Date().toISOString());
      } else setError(r.error);
    });

  return (
    <div className="grid gap-3">
      <label htmlFor={id} className="text-sm font-medium">
        Your private notes for this lesson
      </label>
      <textarea
        id={id}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={() => dirty && save()}
        maxLength={20_000}
        rows={8}
        className="w-full rounded-[10px] border border-input bg-card p-3 text-sm leading-relaxed shadow-card outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
        placeholder="Write key points, questions or code snippets…"
      />
      <div className="flex items-center gap-3">
        <Button type="button" onClick={save} disabled={!dirty || pending} className="h-9 px-4">
          {pending ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
          Save note
        </Button>
        <p className="text-xs text-muted-foreground" aria-live="polite">
          {error ? (
            <span className="text-destructive">{error}</span>
          ) : dirty ? (
            "Unsaved changes"
          ) : savedAt ? (
            `Saved ${new Date(savedAt).toLocaleString()}`
          ) : null}
        </p>
      </div>
    </div>
  );
}

function formatSize(bytes: number | null) {
  if (!bytes) return null;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function ResourcesPanel({ resources }: { resources: PlayerData["resources"] }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (resources.length === 0) {
    return <p className="text-sm text-muted-foreground">No resources for this lesson.</p>;
  }

  const open = async (id: string) => {
    setBusy(id);
    setError(null);
    const r = await getResourceUrlAction(id);
    setBusy(null);
    if (r.ok) window.open(r.url, "_blank", "noopener,noreferrer");
    else setError(r.error);
  };

  return (
    <div className="grid gap-2">
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <ul className="grid gap-2">
        {resources.map((r) => (
          <li key={r.id} className="flex items-center gap-3 rounded-[10px] border p-3 transition-colors hover:bg-muted/40">
            {r.kind === "link" ? (
              <Link2 className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            ) : (
              <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            )}
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{r.title}</span>
              {formatSize(r.fileSize) ? <span className="text-xs text-muted-foreground">{formatSize(r.fileSize)}</span> : null}
            </span>
            <Button type="button" variant="outline" className="h-8 px-3" onClick={() => open(r.id)} disabled={busy === r.id}>
              {busy === r.id ? (
                <LoaderCircle className="animate-spin" aria-hidden="true" />
              ) : r.kind === "link" ? (
                <ExternalLink aria-hidden="true" />
              ) : (
                <Download aria-hidden="true" />
              )}
              {r.kind === "link" ? "Open" : r.downloadable ? "Download" : "View"}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function AssessmentsPanel({ assessments }: { assessments: { assignments: { id: string; title: string }[]; quizzes: { id: string; title: string }[] } }) {
  const items = [
    ...assessments.assignments.map((a) => ({ id: a.id, title: a.title, kind: "Assignment", href: `/student/assignments/${a.id}` })),
    ...assessments.quizzes.map((q) => ({ id: q.id, title: q.title, kind: "Quiz", href: `/student/quizzes/${q.id}` })),
  ];
  if (items.length === 0) return <p className="text-sm text-muted-foreground">No assignments or quizzes for this lesson.</p>;
  return (
    <ul className="grid gap-2">
      {items.map((i) => (
        <li key={i.id}>
          <Link href={i.href} className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm hover:bg-muted/50">
            <span className="font-medium">{i.title}</span>
            <span className="text-xs text-muted-foreground">{i.kind}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
