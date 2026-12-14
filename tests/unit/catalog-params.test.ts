import { describe, expect, it } from "vitest";
import { catalogHref, parseCatalogParams, sanitizeSearch } from "@/features/courses/catalog-params";

describe("sanitizeSearch", () => {
  it("strips filter-syntax characters", () => {
    expect(sanitizeSearch('react),id.eq.1,"x"(')).toBe("react id.eq.1 x");
    expect(sanitizeSearch("  C++  &  C#  ")).toBe("C++ C#");
  });
  it("caps length", () => {
    expect(sanitizeSearch("a".repeat(200))).toHaveLength(80);
  });
});

describe("parseCatalogParams", () => {
  it("defaults", () => {
    expect(parseCatalogParams({})).toEqual({ q: "", sort: "newest", page: 1 });
  });
  it("accepts valid values", () => {
    const q = parseCatalogParams({ q: "design", category: "ui-ux-design", level: "beginner", format: "live", price: "free", sort: "price-asc", page: "3" });
    expect(q).toEqual({ q: "design", category: "ui-ux-design", level: "beginner", format: "live", price: "free", sort: "price-asc", page: 3 });
  });
  it("drops invalid values instead of failing", () => {
    const q = parseCatalogParams({ category: "Bad Slug!", level: "expert", sort: "drop table", page: "-4", price: "cheap" });
    expect(q).toEqual({ q: "", category: undefined, level: undefined, format: undefined, price: undefined, sort: "newest", page: 1 });
  });
  it("takes the first of repeated params", () => {
    expect(parseCatalogParams({ level: ["professional", "beginner"] }).level).toBe("professional");
  });
});

describe("catalogHref", () => {
  it("omits defaults", () => {
    expect(catalogHref({ sort: "newest", page: 1 })).toBe("/courses");
  });
  it("encodes filters", () => {
    expect(catalogHref({ q: "web dev", level: "beginner", page: 2 })).toBe("/courses?q=web+dev&level=beginner&page=2");
  });
});
