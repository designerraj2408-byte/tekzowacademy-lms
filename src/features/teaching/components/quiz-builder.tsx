"use client";

import { useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { deleteQuestionAction, deleteQuizAction, saveQuestionAction, saveQuizSettingsAction } from "../actions";
import { IDLE, OPTION_IDS } from "../schemas";
import { CheckboxField, FormFooter, SaveButton, SelectField, TextAreaField, TextField } from "./form-kit";

type Quiz = {
  id: string;
  title: string;
  instructions: string;
  lesson_id: string | null;
  time_limit_seconds: number | null;
  pass_percentage: number;
  max_attempts: number | null;
  shuffle_questions: boolean;
  is_published: boolean;
} | null;

export function QuizSettingsForm({ courseId, quiz, lessons }: { courseId: string; quiz: Quiz; lessons: { id: string; label: string }[] }) {
  const [state, action] = useActionState(saveQuizSettingsAction, IDLE);
  const router = useRouter();
  const [deleting, startDelete] = useTransition();
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="courseId" value={courseId} />
      <input type="hidden" name="quizId" value={quiz?.id ?? ""} />
      <TextField label="Title" name="title" state={state} defaultValue={quiz?.title} required maxLength={160} />
      <TextAreaField label="Instructions" name="instructions" state={state} defaultValue={quiz?.instructions} rows={3} maxLength={5000} />
      <SelectField label="Show in lesson (optional)" name="lessonId" state={state} defaultValue={quiz?.lesson_id ?? ""} options={[{ value: "", label: "Not linked to a lesson" }, ...lessons.map((l) => ({ value: l.id, label: l.label }))]} />
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField label="Time limit (minutes)" name="timeLimitMinutes" type="number" min={1} max={240} state={state} defaultValue={quiz?.time_limit_seconds ? quiz.time_limit_seconds / 60 : ""} hint="Blank = no limit" />
        <TextField label="Pass mark (%)" name="passPercentage" type="number" min={0} max={100} state={state} defaultValue={quiz?.pass_percentage ?? 60} />
        <TextField label="Max attempts" name="maxAttempts" type="number" min={1} max={100} state={state} defaultValue={quiz?.max_attempts ?? ""} hint="Blank = unlimited" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <CheckboxField label="Shuffle question order" name="shuffle" defaultChecked={quiz?.shuffle_questions ?? false} />
        {quiz ? <CheckboxField label="Published" name="published" defaultChecked={quiz.is_published} hint="Needs at least one question." /> : null}
      </div>
      <FormFooter state={state}>
        <SaveButton>{quiz ? "Save settings" : "Create quiz and add questions"}</SaveButton>
        {quiz ? (
          <Button
            type="button"
            variant="ghost"
            className="h-10 text-destructive"
            disabled={deleting}
            onClick={() =>
              window.confirm("Delete this quiz? Quizzes that students have attempted can't be deleted; unpublish them instead.") &&
              startDelete(async () => {
                const r = await deleteQuizAction(courseId, quiz.id);
                if (r.ok) router.push(`/teacher/courses/${courseId}/assessments`);
                else window.alert(r.error);
              })
            }
          >
            Delete quiz
          </Button>
        ) : null}
      </FormFooter>
    </form>
  );
}

type Question = {
  id: string;
  question_type: "single" | "multiple" | "true_false";
  prompt: string;
  options_json: unknown;
  correct_answer_json: unknown;
  explanation: string | null;
  points: number;
};

function opts(q: Question): { id: string; text: string }[] {
  return Array.isArray(q.options_json) ? (q.options_json as { id: string; text: string }[]) : [];
}
function correct(q: Question): string[] {
  return Array.isArray(q.correct_answer_json) ? (q.correct_answer_json as string[]) : [];
}

export function QuestionList({ courseId, quizId, questions }: { courseId: string; quizId: string; questions: Question[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <div className="grid gap-4">
      {questions.length === 0 ? <p className="text-sm text-muted-foreground">No questions yet.</p> : null}
      <ol className="grid gap-3">
        {questions.map((q, i) =>
          editing === q.id ? (
            <li key={q.id} className="rounded-xl border p-4">
              <QuestionForm courseId={courseId} quizId={quizId} question={q} onDone={() => setEditing(null)} />
            </li>
          ) : (
            <li key={q.id} className="rounded-xl border p-4">
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-muted-foreground">
                    Q{i + 1} · {q.question_type === "multiple" ? "Multiple answers" : q.question_type === "true_false" ? "True / false" : "Single answer"} · {q.points} pt
                  </p>
                  <p className="font-medium whitespace-pre-line">{q.prompt}</p>
                  <ul className="mt-2 grid gap-1 text-sm">
                    {opts(q).map((o) => (
                      <li key={o.id} className={cn("flex items-center gap-1.5", correct(q).includes(o.id) && "font-medium text-success")}>
                        {correct(q).includes(o.id) ? <CheckCircle2 className="size-4" aria-label="Correct" /> : <span className="inline-block size-4" />}
                        {o.text}
                      </li>
                    ))}
                  </ul>
                </div>
                <button type="button" aria-label="Edit question" onClick={() => setEditing(q.id)} className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-muted">
                  <Pencil className="size-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Delete question"
                  disabled={pending}
                  onClick={() =>
                    window.confirm("Delete this question?") &&
                    start(async () => {
                      const r = await deleteQuestionAction(courseId, quizId, q.id);
                      if (!r.ok) window.alert(r.error);
                      router.refresh();
                    })
                  }
                  className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              </div>
            </li>
          ),
        )}
      </ol>
      <div className="rounded-xl border border-dashed p-4">
        <h3 className="mb-3 font-semibold">Add a question</h3>
        <QuestionForm key={questions.length} courseId={courseId} quizId={quizId} question={null} />
      </div>
    </div>
  );
}

function QuestionForm({ courseId, quizId, question, onDone }: { courseId: string; quizId: string; question: Question | null; onDone?: () => void }) {
  const [state, action] = useActionState(async (prev: typeof IDLE, fd: FormData) => {
    const r = await saveQuestionAction(prev, fd);
    if (r.status === "success") onDone?.();
    return r;
  }, IDLE);
  const [type, setType] = useState<Question["question_type"]>(question?.question_type ?? "single");
  const existing = question ? opts(question) : [];
  const key = question ? correct(question) : [];
  const slots = type === "true_false" ? 2 : 6;
  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="courseId" value={courseId} />
      <input type="hidden" name="quizId" value={quizId} />
      <input type="hidden" name="questionId" value={question?.id ?? ""} />
      <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
        <SelectField
          label="Type"
          name="type"
          value={type}
          onChange={(e) => setType(e.target.value as Question["question_type"])}
          options={[
            { value: "single", label: "Single answer" },
            { value: "multiple", label: "Multiple answers (all must be picked)" },
            { value: "true_false", label: "True / false" },
          ]}
        />
        <TextField label="Points" name="points" type="number" min={0} max={100} state={state} defaultValue={question?.points ?? 1} />
      </div>
      <TextAreaField label="Question" name="prompt" state={state} defaultValue={question?.prompt} rows={2} maxLength={5000} required />
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">Options: tick the correct {type === "multiple" ? "answers" : "answer"}</legend>
        {Array.from({ length: slots }, (_, i) => {
          const id = OPTION_IDS[i];
          const text = type === "true_false" ? (i === 0 ? "True" : "False") : (existing.find((o) => o.id === id)?.text ?? "");
          return (
            <div key={`${type}-${id}`} className="flex items-center gap-2">
              <input
                type={type === "multiple" ? "checkbox" : "radio"}
                name="correct"
                value={id}
                defaultChecked={key.includes(id)}
                aria-label={`Option ${id.toUpperCase()} is correct`}
                className="size-4 accent-brand-blue-deep"
              />
              <input
                name="option"
                defaultValue={text}
                readOnly={type === "true_false"}
                placeholder={i < 2 ? `Option ${id.toUpperCase()}` : `Option ${id.toUpperCase()} (optional)`}
                aria-label={`Option ${id.toUpperCase()}`}
                maxLength={2000}
                className="h-9 flex-1 rounded-lg border border-input bg-white px-3 text-sm outline-none read-only:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
              />
            </div>
          );
        })}
        {state.fieldErrors?.options?.[0] || state.fieldErrors?.correct?.[0] ? (
          <p className="text-xs font-medium text-destructive">{state.fieldErrors?.options?.[0] ?? state.fieldErrors?.correct?.[0]}</p>
        ) : null}
      </fieldset>
      <TextAreaField label="Explanation (shown after submitting)" name="explanation" state={state} defaultValue={question?.explanation ?? ""} rows={2} maxLength={5000} />
      <FormFooter state={state}>
        <SaveButton>{question ? "Save question" : "Add question"}</SaveButton>
        {onDone ? (
          <Button type="button" variant="ghost" className="h-10" onClick={onDone}>
            Cancel
          </Button>
        ) : null}
      </FormFooter>
    </form>
  );
}
