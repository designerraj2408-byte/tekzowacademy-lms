"use client";

import { ErrorPanel } from "@/components/states/error-panel";

export default function RootError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <main id="main" className="flex flex-1 flex-col justify-center">
      <ErrorPanel error={error} retry={retry} />
    </main>
  );
}
