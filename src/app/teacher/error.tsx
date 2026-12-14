"use client";

import { ErrorPanel } from "@/components/states/error-panel";

export default function PortalError({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorPanel error={error} retry={retry} homeHref="/teacher/dashboard" />;
}
