"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { CheckCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { markNotificationsReadAction } from "@/features/assessments/actions";

export function MarkAllRead() {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      variant="outline"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const r = await markNotificationsReadAction();
          if (r.ok) toast.success("All notifications marked as read");
          else toast.error(r.error);
          router.refresh();
        })
      }
    >
      <CheckCheck aria-hidden="true" /> Mark all as read
    </Button>
  );
}
