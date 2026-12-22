import { describe, expect, it } from "vitest";
import { istDay, learningStreak, minutesPerDay } from "@/features/learning/streak";

const now = Date.parse("2026-12-22T06:00:00Z"); // 11:30 IST
const day = (offset: number) => istDay(now - offset * 86_400_000);

describe("learningStreak", () => {
  it("counts consecutive days ending today", () => {
    expect(learningStreak([day(0), day(1), day(2), day(4)], now)).toEqual({ current: 3, best: 3 });
  });
  it("keeps yesterday's streak alive until today ends", () => {
    expect(learningStreak([day(1), day(2)], now).current).toBe(2);
  });
  it("is zero after a missed day and tracks the best run", () => {
    expect(learningStreak([day(2), day(3), day(4), day(5)], now)).toEqual({ current: 0, best: 4 });
    expect(learningStreak([], now)).toEqual({ current: 0, best: 0 });
  });
});

describe("minutesPerDay", () => {
  it("buckets watch time into IST days", () => {
    const out = minutesPerDay([{ updated_at: new Date(now).toISOString(), watched_seconds: 600 }], now);
    expect(out).toHaveLength(7);
    expect(out[6].minutes).toBe(10);
    expect(out[0].minutes).toBe(0);
  });
});
