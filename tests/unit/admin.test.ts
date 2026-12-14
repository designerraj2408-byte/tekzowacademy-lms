import { describe, expect, it } from "vitest";
import { csvCell, toCsv } from "@/features/admin/csv";
import { parseAuditFilters, parseCourseFilters, parseRange, parseUserFilters, qs, rangeStart } from "@/features/admin/params";

describe("admin filters", () => {
  it("parses user filters and drops unknown values", () => {
    expect(parseUserFilters({ q: "  ravi ", role: "teacher", status: "active", page: "2" })).toEqual({
      q: "ravi",
      role: "teacher",
      status: "active",
      page: 2,
    });
    expect(parseUserFilters({ role: "root", status: "banned", page: "-3" })).toEqual({ q: "", role: null, status: null, page: 1 });
    expect(parseUserFilters({ q: "x".repeat(300) }).q).toHaveLength(100);
  });
  it("parses course and audit filters", () => {
    expect(parseCourseFilters({ status: "archived" }).status).toBe("archived");
    expect(parseCourseFilters({ status: "deleted" }).status).toBeNull();
    expect(parseAuditFilters({ entity: "course", page: "3" })).toEqual({ entity: "course", page: 3 });
    expect(parseAuditFilters({ entity: "orders" }).entity).toBeNull();
  });
  it("handles report ranges", () => {
    expect(parseRange("90d")).toBe("90d");
    expect(parseRange("forever")).toBe("30d");
    const now = Date.UTC(2026, 11, 14);
    expect(rangeStart("7d", now)).toBe(new Date(Date.UTC(2026, 11, 7)).toISOString());
    expect(rangeStart("all", now)).toBeNull();
  });
  it("builds query strings", () => {
    expect(qs({ q: "a b", role: null, page: 1 })).toBe("?q=a+b");
    expect(qs({ page: 2 })).toBe("?page=2");
    expect(qs({})).toBe("");
  });
});

describe("csv", () => {
  it("escapes quotes, commas and newlines", () => {
    expect(csvCell('Say "hi", ok')).toBe('"Say ""hi"", ok"');
    expect(csvCell("a\nb")).toBe('"a\nb"');
    expect(csvCell(null)).toBe("");
    expect(csvCell(42)).toBe("42");
    expect(csvCell(-5)).toBe("-5");
  });
  it("neutralises spreadsheet formulas", () => {
    expect(csvCell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(csvCell("+1")).toBe("'+1");
    expect(csvCell("@cmd")).toBe("'@cmd");
  });
  it("builds a document with BOM and CRLF", () => {
    const out = toCsv([{ n: "A", v: 1 }], [
      { header: "Name", value: (r) => r.n },
      { header: "Value", value: (r) => r.v },
    ]);
    expect(out).toBe("﻿Name,Value\r\nA,1\r\n");
  });
});
