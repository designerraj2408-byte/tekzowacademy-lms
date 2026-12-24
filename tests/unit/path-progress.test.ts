import { describe, expect, it } from "vitest";
import { pathProgress } from "@/features/learning/path-progress";

describe("pathProgress", () => {
  it("is not started without an enrolled course", () => {
    expect(pathProgress(["a", "b"], new Map([["z", 80]]))).toEqual({ state: "none", percent: 0 });
    expect(pathProgress([], new Map())).toEqual({ state: "none", percent: 0 });
  });
  it("counts courses not yet enrolled as zero", () => {
    expect(pathProgress(["a", "b"], new Map([["a", 100]]))).toEqual({ state: "active", percent: 50 });
  });
  it("completes only when every course is done", () => {
    expect(pathProgress(["a", "b"], new Map([["a", 100], ["b", 99]])).state).toBe("active");
    expect(pathProgress(["a", "b"], new Map([["a", 100], ["b", 100]]))).toEqual({ state: "completed", percent: 100 });
  });
});
