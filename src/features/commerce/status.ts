export const STATUS_LABEL: Record<string, { label: string; tone: "success" | "warning" | "destructive" | "muted" | "info" }> = {
  paid: { label: "Paid", tone: "success" },
  created: { label: "Awaiting payment", tone: "warning" },
  failed: { label: "Payment failed", tone: "destructive" },
  cancelled: { label: "Cancelled", tone: "muted" },
  refunded: { label: "Refunded", tone: "info" },
  partially_refunded: { label: "Partly refunded", tone: "info" },
};
