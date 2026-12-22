"use client";

import { useEffect, useState, useTransition } from "react";
import { LoaderCircle, MessageSquare, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { deleteCommentAction, loadCommentsAction, postCommentAction, type Comment } from "../actions";

export function DiscussionPanel({ lessonId }: { lessonId: string }) {
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [me, setMe] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const load = () =>
    start(async () => {
      const r = await loadCommentsAction(lessonId);
      if (r.ok) {
        setComments(r.comments);
        setMe(r.me);
        setError(null);
      } else setError(r.error);
    });

  useEffect(() => {
    let cancelled = false;
    void loadCommentsAction(lessonId).then((r) => {
      if (cancelled) return;
      if (r.ok) {
        setComments(r.comments);
        setMe(r.me);
      } else setError(r.error);
    });
    return () => {
      cancelled = true;
    };
  }, [lessonId]);

  const post = (body: string, parentId: string | null, done: () => void) =>
    start(async () => {
      const r = await postCommentAction({ lessonId, parentId, body });
      if (!r.ok) {
        setError(r.error);
        return;
      }
      done();
      setReplyTo(null);
      load();
    });

  const remove = (id: string) =>
    start(async () => {
      if (!window.confirm("Delete this post?")) return;
      await deleteCommentAction(id);
      load();
    });

  if (comments === null && !error) return <p className="text-sm text-muted-foreground">Loading discussion…</p>;
  const threads = (comments ?? []).filter((c) => !c.parentId);
  const replies = (id: string) => (comments ?? []).filter((c) => c.parentId === id);
  const dt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" });

  const Post = ({ c, reply }: { c: Comment; reply?: boolean }) => (
    <div className={reply ? "border-l-2 pl-4" : ""}>
      <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <span className="font-semibold text-foreground">{c.authorName}</span>
        {c.isInstructor ? <span className="rounded bg-brand-navy px-1.5 py-0.5 text-[10px] font-semibold text-white">Instructor</span> : null}
        <span>{dt.format(new Date(c.createdAt))}</span>
        {c.authorId === me ? (
          <button type="button" onClick={() => remove(c.id)} className="ml-auto text-muted-foreground hover:text-destructive" aria-label="Delete post">
            <Trash2 className="size-3.5" aria-hidden="true" />
          </button>
        ) : null}
      </p>
      <p className="mt-1 text-sm whitespace-pre-wrap">{c.body}</p>
    </div>
  );

  return (
    <div className="grid gap-5">
      <Composer placeholder="Ask a question or share a tip about this lesson…" pending={pending} onSubmit={(b, done) => post(b, null, done)} />
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      {threads.length === 0 ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground"><MessageSquare className="size-4" aria-hidden="true" /> No questions yet. Start the discussion.</p>
      ) : (
        <ul className="grid gap-4">
          {threads.map((t) => (
            <li key={t.id} className="grid gap-3 rounded-lg border p-4">
              <Post c={t} />
              {replies(t.id).map((r) => <Post key={r.id} c={r} reply />)}
              {replyTo === t.id ? (
                <Composer placeholder="Write a reply…" pending={pending} onSubmit={(b, done) => post(b, t.id, done)} onCancel={() => setReplyTo(null)} />
              ) : (
                <button type="button" onClick={() => setReplyTo(t.id)} className="w-fit text-xs font-medium text-brand-blue-deep hover:underline">Reply</button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Composer({ placeholder, pending, onSubmit, onCancel }: { placeholder: string; pending: boolean; onSubmit: (body: string, done: () => void) => void; onCancel?: () => void }) {
  const [body, setBody] = useState("");
  return (
    <form
      className="grid gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (body.trim()) onSubmit(body, () => setBody(""));
      }}
    >
      <label className="sr-only" htmlFor={`c-${placeholder.length}`}>{placeholder}</label>
      <textarea id={`c-${placeholder.length}`} value={body} onChange={(e) => setBody(e.target.value)} rows={3} maxLength={4000} placeholder={placeholder} className="w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50" />
      <div className="flex gap-2">
        <Button type="submit" disabled={pending || !body.trim()} className="h-9 px-4">
          {pending ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
          Post
        </Button>
        {onCancel ? <Button type="button" variant="ghost" className="h-9 px-3" onClick={onCancel}>Cancel</Button> : null}
      </div>
    </form>
  );
}
