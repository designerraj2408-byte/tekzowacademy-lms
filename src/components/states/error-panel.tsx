"use client";

import Link from "next/link";
import { RotateCcw, TriangleAlert } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";

/**
 * Shared error-boundary UI. Shows a reference code (the server digest) so
 * support can find the matching server log line; never shows the raw error.
 */
export function ErrorPanel({ error, retry, homeHref = "/" }: { error: unknown; retry: () => void; homeHref?: string }) {
  const digest = typeof error === "object" && error !== null && "digest" in error ? String((error as { digest: unknown }).digest) : null;
  return (
    <div role="alert" className="mx-auto flex max-w-md flex-col items-center px-4 py-16 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-destructive/10 text-destructive">
        <TriangleAlert className="size-6" aria-hidden="true" />
      </span>
      <h1 className="mt-4 text-xl font-semibold">Something went wrong</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        This part of the page couldn&apos;t load. Try again; if it keeps happening, contact support
        {digest ? " and mention the reference below" : ""}.
      </p>
      {digest ? <p className="mt-3 rounded bg-muted px-2 py-1 font-mono text-xs">Reference: {digest}</p> : null}
      <div className="mt-6 flex gap-3">
        <Button onClick={() => retry()}>
          <RotateCcw aria-hidden="true" /> Try again
        </Button>
        <Link href={homeHref} className={buttonVariants({ variant: "outline" })}>
          Go to home
        </Link>
      </div>
    </div>
  );
}
