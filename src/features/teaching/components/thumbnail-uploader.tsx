"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ImageUp, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { createThumbnailUploadAction, setThumbnailAction } from "../actions";

export function ThumbnailUploader({ courseId, currentUrl }: { courseId: string; currentUrl: string | null }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upload = async (file: File) => {
    setError(null);
    setBusy(true);
    try {
      const prep = await createThumbnailUploadAction({ courseId, fileName: file.name, fileSize: file.size });
      if (!prep.ok) return setError(prep.error);
      const { error: upErr } = await createClient()
        .storage.from("course-thumbnails")
        .uploadToSignedUrl(prep.path, prep.token, file, { contentType: file.type });
      if (upErr) return setError("The upload failed. Check the file and try again.");
      const done = await setThumbnailAction({ courseId, path: prep.path });
      if (!done.ok) return setError(done.error);
      router.refresh();
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <div className="grid gap-3">
      <div className="relative aspect-video w-full max-w-md overflow-hidden rounded-lg border bg-gradient-to-br from-brand-navy to-brand-blue-deep">
        {currentUrl ? (
          <Image src={currentUrl} alt="Course thumbnail" fill sizes="448px" className="object-cover" />
        ) : (
          <p className="absolute inset-0 grid place-items-center text-sm text-white/80">No thumbnail yet</p>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void upload(f);
        }}
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="outline" className="h-9 px-3" disabled={busy} onClick={() => input.current?.click()}>
          {busy ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <ImageUp aria-hidden="true" />}
          {currentUrl ? "Replace image" : "Upload image"}
        </Button>
        <p className="text-xs text-muted-foreground">JPG, PNG or WebP, up to 5 MB. 16:9 works best (e.g. 1280×720).</p>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
