import { describe, expect, it } from "vitest";
import { safeRedirectPath } from "@/lib/validation/safe-redirect";

describe("safeRedirectPath", () => {
  it("allows same-origin relative paths", () => {
    expect(safeRedirectPath("/student/dashboard")).toBe("/student/dashboard");
    expect(safeRedirectPath("/courses/x?tab=faq")).toBe("/courses/x?tab=faq");
  });
  it.each([
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "javascript:alert(1)",
    "",
    "student",
    "/ok\nSet-Cookie:x",
    null,
    undefined,
    42,
  ])("rejects %s", (value) => {
    expect(safeRedirectPath(value)).toBe("/dashboard");
  });
});
