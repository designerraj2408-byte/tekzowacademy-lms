import { beforeEach, describe, expect, it, vi } from "vitest";

const insert = vi.fn(async () => ({ error: null }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({ from: () => ({ insert }) }) }));
vi.mock("@/lib/security/rate-limit", () => ({ requestIp: async () => "ip", withinLimits: async () => true, TOO_MANY: "Too many" }));
vi.mock("@/lib/log", () => ({ log: { error: vi.fn() } }));

import { sendContactAction } from "@/features/contact/actions";

const send = (extra: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries({ name: "Asha", email: "asha@example.com", message: "Hello there", ...extra })) fd.set(k, v);
  return sendContactAction({ status: "idle" } as never, fd);
};

describe("contact form", () => {
  beforeEach(() => insert.mockClear());

  it("stores a plain message with only the table's columns", async () => {
    expect((await send({ subject: "Fees" })).status).toBe("success");
    expect(insert).toHaveBeenCalledWith({ name: "Asha", email: "asha@example.com", phone: null, subject: "Fees", message: "Hello there" });
  });
  it("puts the date and time of a meeting request in the subject", async () => {
    expect((await send({ kind: "meeting", date: "2099-01-05", slot: "11:00 AM", subject: "UI/UX" })).status).toBe("success");
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ subject: "Meeting request: 2099-01-05, 11:00 AM (UI/UX)" }));
  });
  it("rejects a meeting without a valid future date and slot", async () => {
    const r = await send({ kind: "meeting", date: "2020-01-01" });
    expect(r.status).toBe("error");
    expect(r.fieldErrors).toMatchObject({ date: [expect.any(String)], slot: [expect.any(String)] });
    expect((await send({ kind: "meeting", date: "2099-01-05", slot: "3:33 AM" })).status).toBe("error");
    expect(insert).not.toHaveBeenCalled();
  });
  it("labels quote requests and silently drops bots", async () => {
    await send({ kind: "quote", subject: "ABC College" });
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ subject: "Quote request: ABC College" }));
    insert.mockClear();
    expect((await send({ website: "spam" })).status).toBe("success");
    expect(insert).not.toHaveBeenCalled();
  });
});
