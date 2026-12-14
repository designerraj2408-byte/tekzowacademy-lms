import { cn } from "@/lib/utils";

const STYLE = {
  draft: "bg-muted text-muted-foreground",
  in_review: "bg-warning/10 text-warning",
  published: "bg-success/10 text-success",
  archived: "bg-destructive/10 text-destructive",
} as const;
const LABEL = { draft: "Draft", in_review: "In review", published: "Published", archived: "Archived" } as const;

export function CourseStatusBadge({ status }: { status: keyof typeof STYLE }) {
  return <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-medium", STYLE[status])}>{LABEL[status]}</span>;
}
