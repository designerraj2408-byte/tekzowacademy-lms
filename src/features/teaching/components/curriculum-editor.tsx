"use client";

import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { addLessonAction, addSectionAction, deleteLessonAction, deleteSectionAction, moveLessonAction, moveSectionAction, updateSectionAction } from "../actions";
import { IDLE } from "../schemas";
import { SaveButton, SelectField, TextField } from "./form-kit";

type Lesson = { id: string; title: string; lesson_type: string; status: string; is_preview: boolean; is_required: boolean };
type Section = { id: string; title: string; is_published: boolean; lessons: Lesson[] };

const TYPE_LABEL: Record<string, string> = { video: "Video", article: "Article", embed: "Embed", resource: "Resources", quiz: "Quiz", assignment: "Assignment", live_class: "Live class" };

function IconButton({ label, onClick, disabled, children, danger }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode; danger?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-40",
        danger && "hover:bg-destructive/10 hover:text-destructive",
      )}
    >
      {children}
    </button>
  );
}

export function CurriculumEditor({ courseId, sections }: { courseId: string; sections: Section[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [addState, addAction] = useActionState(addSectionAction, IDLE);

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      setError(null);
      const r = await fn();
      if (!r.ok) setError(r.error ?? "Something went wrong.");
      router.refresh();
    });

  return (
    <div className="grid gap-4">
      {error ? (
        <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {sections.length === 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">No sections yet. Add your first section below.</p>
      ) : null}
      <ol className={cn("grid gap-4", pending && "opacity-70")}>
        {sections.map((s, si) => (
          <li key={s.id} className="rounded-xl border bg-card">
            <SectionHeader
              courseId={courseId}
              section={s}
              first={si === 0}
              last={si === sections.length - 1}
              disabled={pending}
              run={run}
            />
            <ol className="divide-y border-t">
              {s.lessons.map((l, li) => (
                <li key={l.id} className="flex flex-wrap items-center gap-2 px-4 py-2.5">
                  <span className="min-w-0 flex-1">
                    <Link href={`/teacher/courses/${courseId}/lessons/${l.id}`} className="font-medium hover:underline">
                      {l.title}
                    </Link>
                    <span className="ml-2 text-xs text-muted-foreground">
                      {TYPE_LABEL[l.lesson_type] ?? l.lesson_type}
                      {l.is_preview ? " · Free preview" : ""}
                      {!l.is_required ? " · Optional" : ""}
                    </span>
                  </span>
                  <span className={cn("rounded-full px-2 py-0.5 text-xs", l.status === "published" ? "bg-success/10 text-success" : "bg-muted text-muted-foreground")}>
                    {l.status === "published" ? "Published" : "Draft"}
                  </span>
                  <IconButton label="Move lesson up" disabled={pending || li === 0} onClick={() => run(() => moveLessonAction(courseId, s.id, l.id, "up"))}>
                    <ArrowUp className="size-4" aria-hidden="true" />
                  </IconButton>
                  <IconButton label="Move lesson down" disabled={pending || li === s.lessons.length - 1} onClick={() => run(() => moveLessonAction(courseId, s.id, l.id, "down"))}>
                    <ArrowDown className="size-4" aria-hidden="true" />
                  </IconButton>
                  <Link
                    href={`/teacher/courses/${courseId}/lessons/${l.id}`}
                    aria-label={`Edit ${l.title}`}
                    className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <Pencil className="size-4" aria-hidden="true" />
                  </Link>
                  <IconButton
                    label="Delete lesson"
                    danger
                    disabled={pending}
                    onClick={() => {
                      if (window.confirm(`Delete "${l.title}"? Student progress and notes for this lesson will be removed.`)) run(() => deleteLessonAction(courseId, l.id));
                    }}
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </IconButton>
                </li>
              ))}
              <li className="px-4 py-3">
                <AddLessonForm courseId={courseId} sectionId={s.id} />
              </li>
            </ol>
          </li>
        ))}
      </ol>

      <form action={addAction} className="grid gap-3 rounded-xl border border-dashed p-4 sm:grid-cols-[1fr_auto] sm:items-end">
        <input type="hidden" name="courseId" value={courseId} />
        <TextField label="New section" name="title" state={addState} placeholder="e.g. Module 1: Getting started" maxLength={160} />
        <SaveButton>
          <Plus aria-hidden="true" />
          Add section
        </SaveButton>
        {addState.status === "error" ? <p className="text-sm text-destructive sm:col-span-2">{addState.message}</p> : null}
      </form>
    </div>
  );
}

function SectionHeader({
  courseId,
  section,
  first,
  last,
  disabled,
  run,
}: {
  courseId: string;
  section: Section;
  first: boolean;
  last: boolean;
  disabled: boolean;
  run: (fn: () => Promise<{ ok: boolean; error?: string }>) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(section.title);
  return (
    <div className="flex flex-wrap items-center gap-2 px-4 py-3">
      {editing ? (
        <form
          className="flex flex-1 items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setEditing(false);
            run(() => updateSectionAction({ courseId, sectionId: section.id, title }));
          }}
        >
          <label className="sr-only" htmlFor={`sec-${section.id}`}>
            Section title
          </label>
          <input
            id={`sec-${section.id}`}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={160}
            autoFocus
            className="h-9 flex-1 rounded-lg border border-input bg-white px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          />
          <Button type="submit" className="h-9 px-3">
            Save
          </Button>
          <Button type="button" variant="ghost" className="h-9 px-3" onClick={() => (setEditing(false), setTitle(section.title))}>
            Cancel
          </Button>
        </form>
      ) : (
        <h3 className="flex-1 font-semibold">{section.title}</h3>
      )}
      <button
        type="button"
        disabled={disabled}
        onClick={() => run(() => updateSectionAction({ courseId, sectionId: section.id, published: !section.is_published }))}
        className={cn(
          "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium",
          section.is_published ? "bg-success/10 text-success" : "bg-muted text-muted-foreground",
        )}
        aria-label={section.is_published ? "Section is visible. Hide it" : "Section is hidden. Make it visible"}
      >
        {section.is_published ? <Eye className="size-3.5" aria-hidden="true" /> : <EyeOff className="size-3.5" aria-hidden="true" />}
        {section.is_published ? "Visible" : "Hidden"}
      </button>
      {!editing ? (
        <IconButton label="Rename section" disabled={disabled} onClick={() => setEditing(true)}>
          <Pencil className="size-4" aria-hidden="true" />
        </IconButton>
      ) : null}
      <IconButton label="Move section up" disabled={disabled || first} onClick={() => run(() => moveSectionAction(courseId, section.id, "up"))}>
        <ArrowUp className="size-4" aria-hidden="true" />
      </IconButton>
      <IconButton label="Move section down" disabled={disabled || last} onClick={() => run(() => moveSectionAction(courseId, section.id, "down"))}>
        <ArrowDown className="size-4" aria-hidden="true" />
      </IconButton>
      <IconButton
        label="Delete section"
        danger
        disabled={disabled}
        onClick={() => {
          if (window.confirm(`Delete "${section.title}" and its ${section.lessons.length} lesson(s)? This can't be undone.`))
            run(() => deleteSectionAction(courseId, section.id));
        }}
      >
        <Trash2 className="size-4" aria-hidden="true" />
      </IconButton>
    </div>
  );
}

function AddLessonForm({ courseId, sectionId }: { courseId: string; sectionId: string }) {
  const [state, action] = useActionState(addLessonAction, IDLE);
  return (
    <form action={action} className="grid gap-2 sm:grid-cols-[1fr_160px_auto] sm:items-end">
      <input type="hidden" name="courseId" value={courseId} />
      <input type="hidden" name="sectionId" value={sectionId} />
      <TextField label="New lesson" name="title" state={state} placeholder="Lesson title" maxLength={160} />
      <SelectField
        label="Type"
        name="lessonType"
        defaultValue="video"
        options={[
          { value: "video", label: "Video" },
          { value: "article", label: "Article" },
          { value: "embed", label: "Embed" },
          { value: "resource", label: "Resources only" },
        ]}
      />
      <SaveButton className="h-10">
        <Plus aria-hidden="true" />
        Add lesson
      </SaveButton>
      {state.status === "error" && !state.fieldErrors ? <p className="text-sm text-destructive sm:col-span-3">{state.message}</p> : null}
    </form>
  );
}
