/** File rules for assignment uploads (checked on client AND server). */
export function fileExtension(name: string): string {
  const i = name.lastIndexOf(".");
  return i > 0 ? name.slice(i + 1).toLowerCase() : "";
}

/** Strip path parts and unsafe characters; keep the extension. */
export function safeFileName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "file";
  const cleaned = base.normalize("NFKC").replace(/[^\w.\- ]+/g, "_").replace(/\s+/g, "_").replace(/^\.+/, "");
  return (cleaned || "file").slice(-120);
}

export type FileCheck = { ok: true } | { ok: false; error: string };

export function checkFile(
  file: { name: string; size: number },
  rules: { allowedTypes: string[]; maxBytes: number },
): FileCheck {
  const ext = fileExtension(file.name);
  const allowed = rules.allowedTypes.map((t) => t.toLowerCase().replace(/^\./, ""));
  if (!ext || !allowed.includes(ext)) {
    return { ok: false, error: `Allowed file types: ${allowed.join(", ")}.` };
  }
  if (file.size <= 0) return { ok: false, error: "The file is empty." };
  if (file.size > rules.maxBytes) {
    return { ok: false, error: `The file must be ${formatBytes(rules.maxBytes)} or smaller.` };
  }
  return { ok: true };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${Math.round((bytes / (1024 * 1024)) * 10) / 10} MB`;
}
