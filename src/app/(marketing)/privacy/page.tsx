import type { Metadata } from "next";
import { Suspense } from "react";
import { getSiteSettings } from "@/features/settings/queries";

export const metadata: Metadata = { title: "Privacy policy" };

export default function Page() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight text-brand-navy">Privacy policy</h1>
      <Suspense fallback={<div className="mt-6 h-40 animate-pulse rounded-xl bg-muted" aria-hidden="true" />}>
        <Body />
      </Suspense>
    </article>
  );
}

async function Body() {
  const s = await getSiteSettings();
  return (
    <div className="mt-6 grid gap-4 text-muted-foreground">
      {s.privacy.split(/\n{2,}/).map((para, i) => (
        <p key={i} className="whitespace-pre-line leading-relaxed">{para}</p>
      ))}
      <p className="text-sm">Questions? Email {s.contact.email}.</p>
    </div>
  );
}
