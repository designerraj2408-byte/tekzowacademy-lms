import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Verify a certificate", description: "Check that a Tekzow Academy certificate is genuine." };

async function lookup(fd: FormData) {
  "use server";
  const id = String(fd.get("serial") ?? "").trim().toUpperCase();
  if (/^TZA-[A-Z0-9]{6,20}$/.test(id)) redirect(`/verify/${id}`);
  redirect("/verify?invalid=1");
}

export default function VerifyPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight text-brand-navy">Verify a certificate</h1>
      <p className="mt-2 text-muted-foreground">Enter the certificate ID printed at the bottom of a Tekzow Academy certificate.</p>
      <form action={lookup} className="mt-6 flex gap-2">
        <label htmlFor="serial" className="sr-only">Certificate ID</label>
        <input id="serial" name="serial" required placeholder="TZA-XXXXXXXXXX" maxLength={24} className="h-11 min-w-0 flex-1 rounded-lg border bg-white px-3 uppercase outline-none focus-visible:ring-3 focus-visible:ring-ring/50" />
        <button type="submit" className={buttonVariants({ size: "lg" })}>Verify</button>
      </form>
    </div>
  );
}
