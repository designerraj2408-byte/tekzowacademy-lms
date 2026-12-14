import { z } from "zod";

export const quizOptionSchema = z.object({ id: z.string().min(1).max(40), text: z.string().max(2000) });

/** Question as sent to the browser while taking a quiz: no answer key. */
export const safeQuestionSchema = z.object({
  id: z.uuid(),
  type: z.enum(["single", "multiple", "true_false"]),
  prompt: z.string(),
  options: z.array(quizOptionSchema),
  points: z.number(),
});
export type SafeQuestion = z.infer<typeof safeQuestionSchema>;

/** Question in a post-submission review (answer key + explanation). */
export const reviewQuestionSchema = safeQuestionSchema.extend({
  correct: z.array(z.string()),
  explanation: z.string().nullable().optional(),
});
export type ReviewQuestion = z.infer<typeof reviewQuestionSchema>;

export function parseSafeQuestions(json: unknown): SafeQuestion[] {
  const r = z.array(safeQuestionSchema).safeParse(json);
  return r.success ? r.data : [];
}

export function parseReviewQuestions(json: unknown): ReviewQuestion[] {
  const r = z.array(reviewQuestionSchema).safeParse(json);
  return r.success ? r.data : [];
}

export type Answers = Record<string, string[]>;

/**
 * Keep only answers to known questions with known option ids; single-choice
 * questions keep at most one option. Anything else is dropped.
 */
export function sanitizeAnswers(questions: SafeQuestion[], raw: unknown): Answers {
  const out: Answers = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  const input = raw as Record<string, unknown>;
  for (const q of questions) {
    const v = input[q.id];
    if (!Array.isArray(v)) continue;
    const valid = new Set(q.options.map((o) => o.id));
    const picked = [...new Set(v.filter((x): x is string => typeof x === "string" && valid.has(x)))];
    if (picked.length === 0) continue;
    out[q.id] = q.type === "multiple" ? picked : picked.slice(0, 1);
  }
  return out;
}

/** Same rule as the SQL scorer: exact set match, used for review display. */
export function isAnswerCorrect(given: string[] | undefined, correct: string[]): boolean {
  if (!given || correct.length === 0) return false;
  const a = [...new Set(given)].sort();
  const b = [...new Set(correct)].sort();
  return a.length === b.length && a.every((x, i) => x === b[i]);
}
