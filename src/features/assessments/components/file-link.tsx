"use client";

import { useState } from "react";
import { Download, LoaderCircle } from "lucide-react";
import { getSubmissionFileUrlAction } from "../actions";
import { formatBytes } from "../files";

export function SubmissionFileLink({ submissionId, name, size }: { submissionId: string; name: string; size: number | null }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="inline-flex flex-wrap items-center gap-2 text-sm">
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          const r = await getSubmissionFileUrlAction(submissionId);
          setBusy(false);
          if (r.ok) window.open(r.url, "_blank", "noopener,noreferrer");
          else setError(r.error);
        }}
        className="inline-flex items-center gap-1.5 font-medium text-brand-blue-deep hover:underline"
      >
        {busy ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : <Download className="size-4" aria-hidden="true" />}
        {name}
      </button>
      {size ? <span className="text-muted-foreground">({formatBytes(size)})</span> : null}
      {error ? <span className="text-destructive">{error}</span> : null}
    </span>
  );
}
