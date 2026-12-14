import { describe, expect, it } from "vitest";
import { loginSchema, passwordSchema, registerSchema } from "@/features/auth/schemas";

describe("passwordSchema", () => {
  it("accepts letters + digits, 8+ chars", () => {
    expect(passwordSchema.safeParse("learn2026").success).toBe(true);
  });
  it.each(["short1", "onlyletters", "12345678"])("rejects %s", (pw) => {
    expect(passwordSchema.safeParse(pw).success).toBe(false);
  });
});

describe("registerSchema", () => {
  const valid = {
    fullName: "  Asha Rao ",
    email: " Asha@Example.COM ",
    password: "learn2026",
    confirmPassword: "learn2026",
  };
  it("normalizes name and email", () => {
    const r = registerSchema.parse(valid);
    expect(r.fullName).toBe("Asha Rao");
    expect(r.email).toBe("asha@example.com");
  });
  it("flags mismatched confirmation on confirmPassword", () => {
    const r = registerSchema.safeParse({ ...valid, confirmPassword: "different1" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.path).toEqual(["confirmPassword"]);
  });
  it("ignores any client-supplied role field", () => {
    const r = registerSchema.parse({ ...valid, role: "admin" });
    expect(r).not.toHaveProperty("role");
  });
});

describe("loginSchema", () => {
  it("requires a password", () => {
    expect(loginSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
  });
});
