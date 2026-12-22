"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { setWishlistAction } from "../actions";

export function WishlistButton({ courseId, slug, initial, signedIn }: { courseId: string; slug: string; initial: boolean; signedIn: boolean }) {
  const [saved, setSaved] = useState(initial);
  const [pending, start] = useTransition();
  const cls = cn(buttonVariants({ variant: "outline", size: "lg" }), "w-full");
  if (!signedIn) {
    return (
      <Link href={`/login?next=${encodeURIComponent(`/courses/${slug}`)}`} className={cls}>
        <Heart aria-hidden="true" /> Save to wishlist
      </Link>
    );
  }
  return (
    <button
      type="button"
      aria-pressed={saved}
      disabled={pending}
      className={cn(cls, saved && "border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-50 hover:text-rose-700")}
      onClick={() =>
        start(async () => {
          const next = !saved;
          setSaved(next);
          const r = await setWishlistAction({ courseId, saved: next });
          if (!r.ok) {
            setSaved(!next);
            toast.error(r.error);
          } else toast.success(next ? "Saved to your wishlist" : "Removed from your wishlist");
        })
      }
    >
      <Heart className={cn(saved && "fill-current")} aria-hidden="true" />
      {saved ? "Saved to wishlist" : "Save to wishlist"}
    </button>
  );
}
