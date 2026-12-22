import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { CONTACT } from "@/features/marketing/site-content";
import { createPublicClient } from "@/lib/supabase/public";

export const SETTINGS_TAG = "site-settings";

export type ContactSettings = { phone: string; email: string; address: string; whatsapp: string };
export type HomeStat = { label: string; value: string };
export type SocialLinks = Partial<Record<"facebook" | "instagram" | "linkedin" | "youtube" | "x", string>>;
export const SOCIAL_KEYS = ["facebook", "instagram", "linkedin", "youtube", "x"] as const;

/** Public site settings, cached until an admin saves (updateTag). */
export async function getSiteSettings() {
  "use cache";
  cacheLife("hours");
  cacheTag(SETTINGS_TAG);
  const db = createPublicClient();
  const { data } = await db.from("site_settings").select("key, value").eq("is_public", true);
  const map = new Map((data ?? []).map((r) => [r.key, r.value]));
  const contact = { phone: CONTACT.phone, email: CONTACT.email, address: CONTACT.address, whatsapp: "916362850853", ...(map.get("contact") as Partial<ContactSettings> | undefined) };
  const text = (k: string) => (typeof map.get(k) === "string" ? (map.get(k) as string) : "");
  return {
    contact,
    privacy: text("policy_privacy"),
    terms: text("policy_terms"),
    refund: text("policy_refund"),
    homeStats: Array.isArray(map.get("home_stats")) ? (map.get("home_stats") as HomeStat[]).filter((x) => x && typeof x.label === "string" && typeof x.value === "string") : [],
    showPartners: map.get("show_partners") !== false,
    social: Object.fromEntries(
      Object.entries((map.get("social") as SocialLinks | undefined) ?? {}).filter(([k, v]) => (SOCIAL_KEYS as readonly string[]).includes(k) && typeof v === "string" && v.startsWith("https://")),
    ) as SocialLinks,
  };
}
