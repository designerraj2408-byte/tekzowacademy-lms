import type { Enums } from "@/types/database";

export type CourseLevel = Enums<"course_level">;
export type CourseFormat = Enums<"course_format">;

export const LEVELS: readonly CourseLevel[] = ["beginner", "intermediate", "professional"];
export const FORMATS: readonly CourseFormat[] = ["self_paced", "live", "hybrid"];

export const LEVEL_LABEL: Record<CourseLevel, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  professional: "Professional",
};

export const FORMAT_LABEL: Record<CourseFormat, string> = {
  self_paced: "Self-paced",
  live: "Live classes",
  hybrid: "Hybrid",
};

/** Catalogue tabs (spec 2.3: configurable labels). */
export const LEVEL_TABS: readonly { value: CourseLevel | "all"; label: string }[] = [
  { value: "all", label: "All Courses" },
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "professional", label: "Professional" },
];

/** Price filter buckets in minor units (paise). Edit to suit the catalogue. */
export const PRICE_RANGES = {
  free: { label: "Free", min: 0, max: 0 },
  "under-10k": { label: "Under ₹10,000", min: 1, max: 999_999 },
  "10k-25k": { label: "₹10,000 – ₹25,000", min: 1_000_000, max: 2_500_000 },
  "25k-plus": { label: "₹25,000+", min: 2_500_001, max: null },
} as const satisfies Record<string, { label: string; min: number; max: number | null }>;
export type PriceRange = keyof typeof PRICE_RANGES;

export const SORT_OPTIONS = {
  newest: "Newest",
  title: "Title (A–Z)",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
} as const;
export type SortOption = keyof typeof SORT_OPTIONS;

export const CATALOG_PAGE_SIZE = 12;
