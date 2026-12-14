/**
 * Video provider abstraction. Lessons store `video_provider` + `video_asset_id`.
 * Today: YouTube (public/unlisted). To move to a protected provider (Bunny,
 * Mux), add a provider here and a matching player component; lessons keep
 * the same columns.
 */
export const VIDEO_PROVIDERS = ["youtube"] as const;
export type VideoProvider = (typeof VIDEO_PROVIDERS)[number];

const YT_ID = /^[A-Za-z0-9_-]{11}$/;

/** Accepts a bare 11-char ID or any common YouTube URL; returns the ID or null. */
export function parseYouTubeId(input: string | null | undefined): string | null {
  if (!input) return null;
  const value = input.trim();
  if (YT_ID.test(value)) return value;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\.|^m\./, "");
  let candidate: string | null = null;
  if (host === "youtu.be") {
    candidate = url.pathname.slice(1).split("/")[0] ?? null;
  } else if (host === "youtube.com" || host === "youtube-nocookie.com" || host === "music.youtube.com") {
    if (url.pathname === "/watch") candidate = url.searchParams.get("v");
    else {
      const m = url.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/?#]+)/);
      candidate = m?.[1] ?? null;
    }
  }
  return candidate && YT_ID.test(candidate) ? candidate : null;
}

export function isVideoProvider(value: unknown): value is VideoProvider {
  return typeof value === "string" && (VIDEO_PROVIDERS as readonly string[]).includes(value);
}
