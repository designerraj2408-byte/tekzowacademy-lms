"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FileText, Link2, LoaderCircle, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatBytes } from "@/features/assessments/files";
import { createClient } from "@/lib/supabase/client";
import { addResourceFileAction, addResourceLinkAction, createResourceUploadAction, deleteResourceAction } from "../actions";
import { IDLE } from "../schemas";
import { SaveButton, TextField } from "./form-kit";

type Resource = { id: string; title: string; storage_path: string | null; external_url: string | null; file_size: number | null; is_downloadable: boolean };

export function ResourcesManager({ courseId, lessonId, resources }: { courseId: string; lessonId: string; resources: Resource[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [linkState, linkAction] = useActionState(addResourceLinkAction, IDLE);
  const fileInput = useRef<HTMLInputElement>(null);
  const [downloadable, setDownloadable] = useState(true);
  const [uploading, setUploading] = useState(false);

  const upload = async (file: File) => {
    setError(null);
    setUploading(true);
    try {
      const prep = await createResourceUploadAction({ courseId, lessonId, fileName: file.name, fileSize: file.size });
      if (!prep.ok) return setError(prep.error);
      const { error: upErr } = await createClient()
        .storage.from("course-resources")
        .uploadToSignedUrl(prep.path, prep.token, file, { contentType: file.type || "application/octet-stream" });
      if (upErr) return setError("The upload failed. Try again.");
      const r = await addResourceFileAction({ courseId, lessonId, path: prep.path, title: file.name.slice(0, 160), downloadable });
      if (!r.ok) return setError(r.error);
      router.refresh();
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  return (
    <div className="grid gap-4">
      {resources.length ? (
        <ul className="grid gap-2">
          {resources.map((r) => (
            <li key={r.id} className="flex items-center gap-3 rounded-lg border p-3 text-sm">
              {r.external_url ? <Link2 className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" /> : <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />}
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{r.title}</span>
                <span className="text-xs text-muted-foreground">
                  {r.external_url ? r.external_url : `${r.file_size ? formatBytes(r.file_size) : "File"}${r.is_downloadable ? " · downloadable" : " · view only"}`}
                </span>
              </span>
              <button
                type="button"
                aria-label={`Remove ${r.title}`}
                disabled={pending}
                onClick={() =>
                  window.confirm(`Remove "${r.title}"?`) &&
                  start(async () => {
                    const res = await deleteResourceAction(courseId, r.id);
                    if (!res.ok) setError(res.error);
                    router.refresh();
                  })
                }
                className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">No resources yet.</p>
      )}

      <div className="grid gap-2 rounded-lg border border-dashed p-3">
        <input
          ref={fileInput}
          type="file"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void upload(f);
          }}
        />
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" variant="outline" className="h-9 px-3" disabled={uploading} onClick={() => fileInput.current?.click()}>
            {uploading ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <Upload aria-hidden="true" />}
            Upload file
          </Button>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={downloadable} onChange={(e) => setDownloadable(e.target.checked)} className="size-4 accent-brand-blue-deep" />
            Students can download
          </label>
        </div>
        <p className="text-xs text-muted-foreground">PDF, ZIP, images, Office files, code or notebooks · up to 50 MB.</p>
      </div>

      <form action={linkAction} className="grid gap-2 rounded-lg border border-dashed p-3">
        <input type="hidden" name="courseId" value={courseId} />
        <input type="hidden" name="lessonId" value={lessonId} />
        <div className="grid gap-2 sm:grid-cols-2">
          <TextField label="Link title" name="title" state={linkState} maxLength={160} />
          <TextField label="URL" name="url" state={linkState} placeholder="https://…" />
        </div>
        <SaveButton className="h-9 w-fit">Add link</SaveButton>
      </form>

      {error || (linkState.status === "error" && !linkState.fieldErrors) ? (
        <p role="alert" className="text-sm text-destructive">
          {error ?? linkState.message}
        </p>
      ) : null}
    </div>
  );
}
