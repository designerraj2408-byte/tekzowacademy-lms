"use client";

import { useId, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Paperclip, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { createSubmissionUploadAction, submitAssignmentAction } from "../actions";
import { checkFile, formatBytes } from "../files";

export function SubmissionForm({
  assignmentId,
  allowText,
  allowedTypes,
  maxBytes,
  initialText,
  isResubmission,
}: {
  assignmentId: string;
  allowText: boolean;
  allowedTypes: string[];
  maxBytes: number;
  initialText: string;
  isResubmission: boolean;
}) {
  const router = useRouter();
  const textId = useId();
  const fileId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(initialText);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [stage, setStage] = useState<"idle" | "uploading" | "saving">("idle");
  const [, startTransition] = useTransition();
  const busy = stage !== "idle";

  const pick = (f: File | null) => {
    setError(null);
    if (!f) return setFile(null);
    const check = checkFile({ name: f.name, size: f.size }, { allowedTypes, maxBytes });
    if (!check.ok) {
      setError(check.error);
      if (inputRef.current) inputRef.current.value = "";
      return setFile(null);
    }
    setFile(f);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!text.trim() && !file) return setError("Add a written answer or attach a file.");

    startTransition(async () => {
      let filePath: string | undefined;
      if (file) {
        setStage("uploading");
        const prep = await createSubmissionUploadAction({ assignmentId, fileName: file.name, fileSize: file.size });
        if (!prep.ok) {
          setStage("idle");
          return setError(prep.error);
        }
        const { error: upErr } = await createClient()
          .storage.from("assignment-submissions")
          .uploadToSignedUrl(prep.path, prep.token, file, { contentType: file.type || "application/octet-stream" });
        if (upErr) {
          setStage("idle");
          return setError("The upload failed. Check your connection and try again.");
        }
        filePath = prep.path;
      }
      setStage("saving");
      const r = await submitAssignmentAction({ assignmentId, text: allowText ? text : undefined, filePath, fileName: file?.name });
      setStage("idle");
      if (!r.ok) return setError(r.error);
      setFile(null);
      if (inputRef.current) inputRef.current.value = "";
      setSuccess(isResubmission ? "Resubmitted. Your teacher will review it." : "Submitted. Your teacher will review it.");
      router.refresh();
    });
  };

  return (
    <form onSubmit={submit} className="grid gap-4" noValidate>
      {allowText ? (
        <div className="grid gap-1.5">
          <label htmlFor={textId} className="text-sm font-medium">
            Your answer
          </label>
          <textarea
            id={textId}
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={8}
            maxLength={50_000}
            className="w-full rounded-lg border border-input bg-white p-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          />
        </div>
      ) : null}
      <div className="grid gap-1.5">
        <label htmlFor={fileId} className="text-sm font-medium">
          Attach a file <span className="font-normal text-muted-foreground">(optional{allowText ? "" : " – required"})</span>
        </label>
        <input
          ref={inputRef}
          id={fileId}
          type="file"
          accept={allowedTypes.map((t) => `.${t.replace(/^\./, "")}`).join(",")}
          onChange={(e) => pick(e.target.files?.[0] ?? null)}
          className="text-sm file:mr-3 file:rounded-md file:border-0 file:bg-secondary file:px-3 file:py-1.5 file:text-sm file:font-medium"
        />
        <p className="text-xs text-muted-foreground">
          {allowedTypes.join(", ")} · up to {formatBytes(maxBytes)}
        </p>
        {file ? (
          <p className="flex items-center gap-2 text-sm">
            <Paperclip className="size-4" aria-hidden="true" />
            {file.name} ({formatBytes(file.size)})
            <button
              type="button"
              onClick={() => {
                setFile(null);
                if (inputRef.current) inputRef.current.value = "";
              }}
              className="rounded p-0.5 hover:bg-muted"
              aria-label="Remove file"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </p>
        ) : null}
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {success ? (
        <p role="status" className="text-sm text-success">
          {success}
        </p>
      ) : null}
      <Button type="submit" disabled={busy} className="h-10 w-fit px-5">
        {busy ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
        {stage === "uploading" ? "Uploading…" : stage === "saving" ? "Submitting…" : isResubmission ? "Resubmit" : "Submit"}
      </Button>
    </form>
  );
}
