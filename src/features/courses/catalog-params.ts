import { z } from "zod";
import { FORMATS, LEVELS, PRICE_RANGES, SORT_OPTIONS, type PriceRange, type SortOption } from "./constants";

/** Raw Next searchParams value. */
type Raw = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Keep search text to letters/digits/space and a few safe symbols. */
export function sanitizeSearch(input: string): string {
  return input
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}\s+#.\-/]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

const schema = z.object({
  q: z.string().optional().transform((v) => (v ? sanitizeSearch(v) : "")),
  category: z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .max(80)
    .optional()
    .catch(undefined),
  level: z.enum(LEVELS as [string, ...string[]]).optional().catch(undefined),
  format: z.enum(FORMATS as [string, ...string[]]).optional().catch(undefined),
  price: z.enum(Object.keys(PRICE_RANGES) as [PriceRange, ...PriceRange[]]).optional().catch(undefined),
  sort: z.enum(Object.keys(SORT_OPTIONS) as [SortOption, ...SortOption[]]).catch("newest").default("newest"),
  page: z.coerce.number().int().min(1).max(500).catch(1).default(1),
  view: z.enum(["grid", "list"]).optional().catch(undefined),
});

export type CatalogQuery = {
  q: string;
  category?: string;
  level?: (typeof LEVELS)[number];
  format?: (typeof FORMATS)[number];
  price?: PriceRange;
  sort: SortOption;
  page: number;
  /** Presentation only; "grid" is the default and omitted from URLs. */
  view?: "grid" | "list";
};

/** Untrusted URL params → a safe, normalized catalogue query. Never throws. */
export function parseCatalogParams(raw: Raw): CatalogQuery {
  const parsed = schema.safeParse({
    q: first(raw.q),
    category: first(raw.category) || undefined,
    level: first(raw.level) || undefined,
    format: first(raw.format) || undefined,
    price: first(raw.price) || undefined,
    sort: first(raw.sort) || undefined,
    page: first(raw.page) || undefined,
    view: first(raw.view) || undefined,
  });
  if (!parsed.success) return { q: "", sort: "newest", page: 1 };
  return parsed.data as CatalogQuery;
}

/** Build a /courses URL, dropping defaults; `page` resets unless given. */
export function catalogHref(query: Partial<CatalogQuery>): string {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.category) params.set("category", query.category);
  if (query.level) params.set("level", query.level);
  if (query.format) params.set("format", query.format);
  if (query.price) params.set("price", query.price);
  if (query.sort && query.sort !== "newest") params.set("sort", query.sort);
  if (query.page && query.page > 1) params.set("page", String(query.page));
  if (query.view === "list") params.set("view", "list");
  const s = params.toString();
  return s ? `/courses?${s}` : "/courses";
}
