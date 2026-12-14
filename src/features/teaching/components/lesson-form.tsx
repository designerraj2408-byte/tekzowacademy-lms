"use client";

import { useActionState, useState } from "react";
import { updateLessonAction } from "../actions";
import { IDLE } from "../schemas";
import { CheckboxField, FormFooter, SelectField, TextAreaField, TextField } from "./form-kit";

type Props = {
  courseId: string;
  lesson: {
    id: string;
    title: string;
    lesson_type: string;
    status: string;
    is_preview: boolean;
    is_required: boolean;
    duration_seconds: number | null;
    videoAssetId: string | null;
    contentJson: Record<string, unknown>;
  };
};

const text = (v: unknown) => (typeof v === "string" ? v : "");

export function LessonForm({ courseId, lesson }: Props) {
  const [state, action] = useActionState(updateLessonAction, IDLE);
  const editable = ["video", "article", "embed", "resource"].includes(lesson.lesson_type) ? lesson.lesson_type : "article";
  const [type, setType] = useState(editable);
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="courseId" value={courseId} />
      <input type="hidden" name="lessonId" value={lesson.id} />
      <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
        <TextField label="Lesson title" name="title" state={state} defaultValue={lesson.title} required maxLength={160} />
        <SelectField
          label="Type"
          name="lessonType"
          state={state}
          value={type}
          onChange={(e) => setType(e.target.value)}
          options={[
            { value: "video", label: "Video" },
            { value: "article", label: "Article" },
            { value: "embed", label: "Embed (https link)" },
            { value: "resource", label: "Resources only" },
          ]}
        />
      </div>

      {type === "video" ? (
        <>
          <TextField
            label="YouTube video"
            name="videoUrl"
            state={state}
            defaultValue={lesson.videoAssetId ? `https://youtu.be/${lesson.videoAssetId}` : ""}
            placeholder="https://www.youtube.com/watch?v=… or youtu.be/…"
            hint="Upload the video to YouTube as Unlisted, then paste its link here."
          />
          <TextAreaField label="Summary (optional)" name="summary" state={state} defaultValue={text(lesson.contentJson.summary)} rows={4} hint="Shown under the video." />
        </>
      ) : null}
      {type === "article" ? (
        <TextAreaField label="Article" name="body" state={state} defaultValue={text(lesson.contentJson.body)} rows={16} hint="Plain text. Leave a blank line between paragraphs." />
      ) : null}
      {type === "embed" ? (
        <TextField label="Embed link" name="embedUrl" state={state} defaultValue={text(lesson.contentJson.url)} placeholder="https://…" hint="Students get a button that opens this link." />
      ) : null}
      {type === "resource" ? (
        <TextAreaField label="Notes (optional)" name="summary" state={state} defaultValue={text(lesson.contentJson.summary)} rows={4} hint="Add files and links in the Resources panel." />
      ) : null}

      <TextField
        label="Duration (minutes)"
        name="durationMinutes"
        type="number"
        min={0}
        step="0.5"
        state={state}
        className="max-w-48"
        defaultValue={lesson.duration_seconds ? Math.round((lesson.duration_seconds / 60) * 10) / 10 : ""}
      />
      <div className="grid gap-3 sm:grid-cols-3">
        <CheckboxField label="Published" name="published" defaultChecked={lesson.status === "published"} hint="Visible to enrolled students." />
        <CheckboxField label="Free preview" name="isPreview" defaultChecked={lesson.is_preview} hint="Anyone can watch it from the course page." />
        <CheckboxField label="Required" name="isRequired" defaultChecked={lesson.is_required} hint="Counts toward course progress." />
      </div>
      <FormFooter state={state} />
    </form>
  );
}
