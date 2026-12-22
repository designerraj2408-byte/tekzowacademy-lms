"use client";

import { useActionState, useState } from "react";
import type { ActionState } from "@/features/teaching/schemas";

/** Remounts a "create" form after each successful save so its fields clear. */
function useResetKey(state: ActionState) {
  const [seen, setSeen] = useState(state);
  const [n, setN] = useState(0);
  if (seen !== state) {
    setSeen(state);
    if (state.status === "success") setN(n + 1);
  }
  return n;
}
import { CheckboxField, FormFooter, SaveButton, SelectField, TextAreaField, TextField } from "@/features/teaching/components/form-kit";
import { IDLE } from "@/features/teaching/schemas";
import { addPathCourseAction, saveLearningPathAction, saveTestimonialAction } from "../content-actions";

type Testimonial = { id: string; name: string; role: string; course_title: string; quote: string; rating: number | null; outcome: string; sort_order: number; is_published: boolean };

export function TestimonialForm({ t }: { t?: Testimonial }) {
  const [state, action] = useActionState(saveTestimonialAction, IDLE);
  const reset = useResetKey(state);
  return (
    <form action={action} className="grid gap-3" key={t ? "edit" : reset}>
      {t ? <input type="hidden" name="testimonialId" value={t.id} /> : null}
      <div className="grid gap-3 sm:grid-cols-3">
        <TextField label="Student name" name="name" state={state} required maxLength={80} defaultValue={t?.name} />
        <TextField label="Role (optional)" name="role" state={state} maxLength={80} defaultValue={t?.role} placeholder="e.g. Student" />
        <TextField label="Course (optional)" name="courseTitle" state={state} maxLength={120} defaultValue={t?.course_title} />
      </div>
      <TextAreaField label="Testimonial" name="quote" state={state} required rows={3} maxLength={1200} defaultValue={t?.quote} hint="Use the student's own words, with their permission." />
      <div className="grid gap-3 sm:grid-cols-[1fr_1.6fr_120px]">
        <SelectField label="Rating" name="rating" state={state} defaultValue={t?.rating ? String(t.rating) : ""} options={[{ value: "", label: "No rating" }, ...[5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: `${n} / 5` }))]} />
        <TextField label="Documented outcome (optional)" name="outcome" state={state} maxLength={120} defaultValue={t?.outcome} placeholder="Only if verified" />
        <TextField label="Order" name="sortOrder" type="number" state={state} defaultValue={t?.sort_order ?? 0} />
      </div>
      <CheckboxField label="Show on the website" name="isPublished" defaultChecked={t?.is_published ?? true} />
      <FormFooter state={state}><SaveButton>{t ? "Save" : "Add testimonial"}</SaveButton></FormFooter>
    </form>
  );
}

type Path = { id: string; slug: string; title: string; summary: string; description: string; skills: string[]; projects: string[]; careers: string[]; duration_label: string | null; category_id: string | null; sort_order: number; is_published: boolean };

export function LearningPathForm({ p, categories }: { p?: Path; categories: { id: string; name: string }[] }) {
  const [state, action] = useActionState(saveLearningPathAction, IDLE);
  const reset = useResetKey(state);
  return (
    <form action={action} className="grid gap-3" key={p ? "edit" : reset}>
      {p ? <input type="hidden" name="pathId" value={p.id} /> : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField label="Title" name="title" state={state} required maxLength={100} defaultValue={p?.title} placeholder="e.g. Full Stack Developer" />
        <TextField label="URL slug" name="slug" state={state} required maxLength={80} defaultValue={p?.slug} placeholder="full-stack-developer" />
      </div>
      <TextField label="Summary" name="summary" state={state} required maxLength={240} defaultValue={p?.summary} />
      <TextAreaField label="Description (optional)" name="description" state={state} rows={3} maxLength={4000} defaultValue={p?.description} />
      <div className="grid gap-3 sm:grid-cols-3">
        <TextAreaField label="Skills (one per line)" name="skills" state={state} rows={5} defaultValue={p?.skills.join("\n")} />
        <TextAreaField label="Projects (one per line)" name="projects" state={state} rows={5} defaultValue={p?.projects.join("\n")} />
        <TextAreaField label="Career roles (one per line)" name="careers" state={state} rows={5} defaultValue={p?.careers.join("\n")} />
      </div>
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_120px]">
        <TextField label="Duration label (optional)" name="durationLabel" state={state} maxLength={60} defaultValue={p?.duration_label ?? ""} placeholder="Only if confirmed, e.g. 6 months" />
        <SelectField label="Category (fallback courses)" name="categoryId" state={state} defaultValue={p?.category_id ?? ""} options={[{ value: "", label: "None" }, ...categories.map((c) => ({ value: c.id, label: c.name }))]} />
        <TextField label="Order" name="sortOrder" type="number" state={state} defaultValue={p?.sort_order ?? 0} />
      </div>
      <CheckboxField label="Published" name="isPublished" defaultChecked={p?.is_published ?? false} />
      <FormFooter state={state}><SaveButton>{p ? "Save" : "Create path"}</SaveButton></FormFooter>
    </form>
  );
}

export function AddPathCourseForm({ pathId, courses }: { pathId: string; courses: { id: string; title: string }[] }) {
  const [state, action] = useActionState(addPathCourseAction, IDLE);
  if (!courses.length) return <p className="text-xs text-muted-foreground">No more published courses to add.</p>;
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-[1fr_180px_auto] sm:items-end">
      <input type="hidden" name="pathId" value={pathId} />
      <SelectField label="Add a course" name="courseId" state={state} options={courses.map((c) => ({ value: c.id, label: c.title }))} />
      <SelectField label="Stage" name="stage" state={state} options={[{ value: "beginner", label: "Beginner" }, { value: "intermediate", label: "Intermediate" }, { value: "professional", label: "Advanced" }]} />
      <SaveButton>Add</SaveButton>
      {state.status === "error" ? <p role="alert" className="text-sm text-destructive sm:col-span-3">{state.message}</p> : null}
    </form>
  );
}
