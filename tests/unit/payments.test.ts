import { createHmac } from "node:crypto";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
process.env.NEXT_PUBLIC_SUPABASE_URL ??= "https://example.supabase.co";
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??= "test-anon-key-test-anon-key";
const { signPayment, verifyPaymentSignature, verifyWebhookSignature } = await import("@/lib/razorpay");
const { watchedPercent } = await import("@/features/learning/watch-store");
const { publicStorageUrl } = await import("@/lib/storage");

describe("razorpay signatures", () => {
  const secret = "test_secret";
  it("accepts a correct checkout signature", () => {
    const sig = signPayment("order_1", "pay_1", secret);
    expect(verifyPaymentSignature("order_1", "pay_1", sig, secret)).toBe(true);
  });
  it("rejects tampered ids or wrong secrets", () => {
    const sig = signPayment("order_1", "pay_1", secret);
    expect(verifyPaymentSignature("order_2", "pay_1", sig, secret)).toBe(false);
    expect(verifyPaymentSignature("order_1", "pay_1", sig, "other")).toBe(false);
    expect(verifyPaymentSignature("order_1", "pay_1", "short", secret)).toBe(false);
  });
  it("verifies webhook bodies", () => {
    const body = '{"event":"payment.captured"}';
    const sig = createHmac("sha256", "wh").update(body).digest("hex");
    expect(verifyWebhookSignature(body, sig, "wh")).toBe(true);
    expect(verifyWebhookSignature(body + " ", sig, "wh")).toBe(false);
  });
});

describe("video watch percent", () => {
  it("is 0 without a duration and capped at 100", () => {
    expect(watchedPercent({ watchedSeconds: 50, durationSeconds: null })).toBe(0);
    expect(watchedPercent({ watchedSeconds: 89, durationSeconds: 100 })).toBe(89);
    expect(watchedPercent({ watchedSeconds: 500, durationSeconds: 100 })).toBe(100);
  });
});

describe("thumbnail urls", () => {
  it("serves bundled brand images directly and rejects traversal", () => {
    expect(publicStorageUrl("course-thumbnails", "/brand/courses/course-1.png")).toBe("/brand/courses/course-1.png");
    expect(publicStorageUrl("course-thumbnails", "/brand/../secret")).not.toBe("/brand/../secret");
  });
});
