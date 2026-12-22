export function initialsOf(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
}

const PROVIDER: Record<string, string> = { zoom: "Zoom", google_meet: "Google Meet", teams: "Microsoft Teams", other: "Online" };
export const providerLabel = (p: string) => PROVIDER[p] ?? "Online";
