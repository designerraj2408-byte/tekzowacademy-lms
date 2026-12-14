"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { LoaderCircle, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { saveQuizAnswersAction, submitQuizAction } from "../actions";
import type { Answers, SafeQuestion } from "../quiz";

function formatRemaining(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, "0")}`;
}

export function QuizRunner({
  quizId,
  attemptId,
  questions,
  initialAnswers,
  expiresAt,
}: {
  quizId: string;
  attemptId: string;
  questions: SafeQuestion[];
  initialAnswers: Answers;
  expiresAt: string | null;
}) {
  const [answers, setAnswers] = useState<Answers>(initialAnswers);
  const [error, setError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<"saved" | "saving" | "dirty">("saved");
  const [pending, startTransition] = useTransition();
  const [remaining, setRemaining] = useState<number | null>(null);
  const answersRef = useRef(answers);
  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);
  const submittedRef = useRef(false);

  const submit = useCallback(() => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setError(null);
    startTransition(async () => {
      const r = await submitQuizAction({ attemptId, quizId, answers: answersRef.current });
      // On success the action redirects; we only get here on failure.
      if (r && !r.ok) {
        submittedRef.current = false;
        setError(r.error);
      }
    });
  }, [attemptId, quizId]);

  // Countdown + auto-submit when time runs out.
  useEffect(() => {
    if (!expiresAt) return;
    const end = new Date(expiresAt).getTime();
    const tick = () => {
      const left = end - Date.now();
      setRemaining(left);
      if (left <= 0) submit();
    };
    tick();
    const t = window.setInterval(tick, 1000);
    return () => window.clearInterval(t);
  }, [expiresAt, submit]);

  // Autosave answers a moment after each change.
  useEffect(() => {
    if (saveState !== "dirty") return;
    const t = window.setTimeout(async () => {
      setSaveState("saving");
      const r = await saveQuizAnswersAction({ attemptId, answers: answersRef.current });
      setSaveState(r.ok ? "saved" : "dirty");
    }, 1200);
    return () => window.clearTimeout(t);
  }, [answers, saveState, attemptId]);

  const choose = (q: SafeQuestion, optionId: string, checked: boolean) => {
    setAnswers((prev) => {
      const cur = prev[q.id] ?? [];
      const next = q.type === "multiple" ? (checked ? [...new Set([...cur, optionId])] : cur.filter((x) => x !== optionId)) : [optionId];
      return { ...prev, [q.id]: next };
    });
    setSaveState("dirty");
  };

  const answered = questions.filter((q) => (answers[q.id] ?? []).length > 0).length;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (answered < questions.length && !window.confirm(`You have answered ${answered} of ${questions.length} questions. Submit anyway?`)) return;
        submit();
      }}
      className="grid gap-5"
    >
      <div className="sticky top-0 z-10 -mx-1 flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-background/95 px-4 py-2 text-sm backdrop-blur">
        <span>
          {answered} of {questions.length} answered
          <span className="ml-3 text-xs text-muted-foreground" aria-live="polite">
            {saveState === "saving" ? "Saving…" : saveState === "saved" ? "All answers saved" : ""}
          </span>
        </span>
        {remaining !== null ? (
          <span
            className={cn("inline-flex items-center gap-1.5 font-medium tabular-nums", remaining < 60_000 && "text-destructive")}
            role="timer"
            aria-label="Time remaining"
          >
            <Timer className="size-4" aria-hidden="true" />
            {formatRemaining(remaining)}
          </span>
        ) : null}
      </div>

      <ol className="grid gap-4">
        {questions.map((q, i) => (
          <li key={q.id} className="rounded-xl border bg-card p-5">
            <fieldset className="grid gap-3">
              <legend className="mb-2 grid gap-1">
                <span className="text-xs text-muted-foreground">
                  Question {i + 1} · {q.points} point{q.points === 1 ? "" : "s"}
                  {q.type === "multiple" ? " · select all that apply" : ""}
                </span>
                <span className="font-medium whitespace-pre-line">{q.prompt}</span>
              </legend>
              {q.options.map((o) => {
                const checked = (answers[q.id] ?? []).includes(o.id);
                return (
                  <label
                    key={o.id}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm hover:bg-muted/50 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50",
                      checked && "border-brand-cyan bg-accent/40",
                    )}
                  >
                    <input
                      type={q.type === "multiple" ? "checkbox" : "radio"}
                      name={q.id}
                      value={o.id}
                      checked={checked}
                      onChange={(e) => choose(q, o.id, e.target.checked)}
                      disabled={pending}
                      className="mt-0.5 size-4 accent-brand-blue-deep"
                    />
                    <span className="whitespace-pre-line">{o.text}</span>
                  </label>
                );
              })}
            </fieldset>
          </li>
        ))}
      </ol>

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <Button type="submit" disabled={pending} className="h-11 w-fit px-6">
        {pending ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
        Submit quiz
      </Button>
    </form>
  );
}
