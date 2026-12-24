import { describe, expect, it } from "vitest";
import { googleCalendarUrl, monthGrid, shiftMonth } from "@/features/learning/calendar";

describe("class calendar", () => {
  it("builds full Monday-first weeks", () => {
    const g = monthGrid("2027-02"); // 1 Feb 2027 is a Monday, 28 days
    expect(g).toHaveLength(28);
    expect(g[0]).toEqual({ date: "2027-02-01", day: 1, inMonth: true });
    const dec = monthGrid("2026-12"); // 1 Dec 2026 is a Tuesday
    expect(dec[0]).toEqual({ date: "2026-11-30", day: 30, inMonth: false });
    expect(dec.length % 7).toBe(0);
    expect(dec.filter((d) => d.inMonth)).toHaveLength(31);
  });
  it("moves across years", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2027-01", -1)).toBe("2026-12");
  });
  it("creates a calendar link in UTC", () => {
    const u = new URL(googleCalendarUrl({ title: "React & Hooks", course: "Web", startsAt: "2027-01-05T10:00:00+05:30", endsAt: "2027-01-05T11:00:00+05:30" }));
    expect(u.searchParams.get("dates")).toBe("20270105T043000Z/20270105T053000Z");
    expect(u.searchParams.get("text")).toBe("React & Hooks");
  });
});
