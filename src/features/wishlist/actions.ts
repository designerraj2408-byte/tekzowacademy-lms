"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({ courseId: z.uuid(), saved: z.boolean() });

export async function setWishlistAction(input: z.input<typeof schema>): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid request." };
  const user = await getCurrentUser();
  if (!user || user.status !== "active") return { ok: false, error: "Log in to save courses." };
  const supabase = await createClient();
  const { courseId, saved } = parsed.data;
  const { error } = saved
    ? await supabase.from("wishlists").upsert({ course_id: courseId }, { onConflict: "user_id,course_id", ignoreDuplicates: true })
    : await supabase.from("wishlists").delete().eq("course_id", courseId);
  if (error) return { ok: false, error: "Couldn't update your wishlist." };
  revalidatePath("/student/wishlist");
  return { ok: true };
}
