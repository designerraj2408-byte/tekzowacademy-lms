"use client";

import { useActionState } from "react";
import { FORMAT_LABEL, FORMATS, LEVEL_LABEL, LEVELS } from "@/features/courses/constants";
import { updateCourseDetailsAction } from "../actions";
import { IDLE } from "../schemas";
import { FormFooter, SelectField, TextAreaField, TextField } from "./form-kit";

type Course = {
  id: string;
  title: string;
  category_id: string;
  level: string;
  format: string;
  language: string;
  short_description: string;
  description: string;
  outcomes: string[];
  prerequisites: string[];
  duration_minutes: number | null;
  visibility: string;
  status: string;
};

export function CourseDetailsForm({ course, categories }: { course: Course; categories: { id: string; name: string }[] }) {
  const [state, action] = useActionState(updateCourseDetailsAction, IDLE);
  const lockedVisibility = course.status === "published";
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="courseId" value={course.id} />
      <TextField label="Title" name="title" state={state} defaultValue={course.title} required maxLength={160} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField label="Category" name="categoryId" state={state} defaultValue={course.category_id} options={categories.map((c) => ({ value: c.id, label: c.name }))} />
        <TextField label="Language" name="language" state={state} defaultValue={course.language} maxLength={40} />
        <SelectField label="Level" name="level" state={state} defaultValue={course.level} options={LEVELS.map((l) => ({ value: l, label: LEVEL_LABEL[l] }))} />
        <SelectField label="Format" name="format" state={state} defaultValue={course.format} options={FORMATS.map((f) => ({ value: f, label: FORMAT_LABEL[f] }))} />
        <TextField
          label="Total duration (minutes)"
          name="durationMinutes"
          type="number"
          min={0}
          inputMode="numeric"
          state={state}
          defaultValue={course.duration_minutes ?? ""}
          hint="Real running time of the course content. Leave blank if unsure."
        />
        {lockedVisibility ? (
          <>
            <input type="hidden" name="visibility" value={course.visibility} />
            <div className="grid gap-1.5">
              <span className="text-sm font-medium">Visibility</span>
              <p className="flex h-10 items-center text-sm capitalize text-muted-foreground">{course.visibility} (ask an admin to change)</p>
            </div>
          </>
        ) : (
          <SelectField
            label="Visibility"
            name="visibility"
            state={state}
            defaultValue={course.visibility}
            options={[
              { value: "public", label: "Public: listed in the catalogue" },
              { value: "unlisted", label: "Unlisted: only people with the link" },
              { value: "private", label: "Private: enrolled students only" },
            ]}
          />
        )}
      </div>
      <TextAreaField label="Short description" name="shortDescription" state={state} defaultValue={course.short_description} rows={2} maxLength={300} hint="Shown on course cards (up to 300 characters)." />
      <TextAreaField label="Full description" name="description" state={state} defaultValue={course.description} rows={8} maxLength={20000} hint="Plain text. Leave a blank line between paragraphs." />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextAreaField label="What students will learn" name="outcomes" state={state} defaultValue={course.outcomes.join("\n")} rows={6} hint="One outcome per line." />
        <TextAreaField label="Prerequisites" name="prerequisites" state={state} defaultValue={course.prerequisites.join("\n")} rows={6} hint="One per line. Leave blank if none." />
      </div>
      <FormFooter state={state} />
    </form>
  );
}
