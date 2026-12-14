import { describe, expect, it } from "vitest";
import { formatMoney, priceDisplay } from "@/lib/money";

const norm = (s: string) => s.replace(/\s/g, " ");

describe("formatMoney", () => {
  it("formats paise as rupees with Indian grouping", () => {
    expect(norm(formatMoney(1_250_000))).toBe("₹12,500");
    expect(norm(formatMoney(149_950))).toBe("₹1,499.50");
  });
});

describe("priceDisplay", () => {
  it("unset when no price", () => {
    expect(priceDisplay(null, null, null)).toEqual({ kind: "unset" });
  });
  it("free when effective price is zero", () => {
    expect(priceDisplay(0, null, "INR").kind).toBe("free");
    expect(priceDisplay(500_000, 0, "INR").kind).toBe("free");
  });
  it("shows sale price, original and discount", () => {
    const p = priceDisplay(2_000_000, 1_500_000, "INR");
    expect(p.kind).toBe("paid");
    if (p.kind !== "paid") return;
    expect(norm(p.current)).toBe("₹15,000");
    expect(norm(p.original!)).toBe("₹20,000");
    expect(p.discountPercent).toBe(25);
  });
  it("no discount when sale equals price", () => {
    const p = priceDisplay(1_000_000, 1_000_000, "INR");
    expect(p.kind === "paid" && p.original).toBe(null);
  });
});
