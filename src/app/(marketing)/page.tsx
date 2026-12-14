import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Phase 1 placeholder home. The full landing page is built in Phase 2. */
export default function HomePage() {
  return (
    <section className="bg-white">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-28">
        <p className="text-sm font-semibold tracking-wide text-brand-blue-deep uppercase">Tekzow Academy</p>
        <h1 className="mt-3 max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">
          Learn. Build. <span className="text-brand-blue-deep">Get Hired.</span>
        </h1>
        <p className="mt-5 max-w-xl text-lg text-muted-foreground">
          Structured, project-based courses with mentor support, from your first lesson to your first role.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/register" className={cn(buttonVariants({ size: "lg" }), "h-11 px-5")}>
            Get started
          </Link>
          <Link href="/login" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-11 px-5")}>
            Log in
          </Link>
        </div>
      </div>
    </section>
  );
}
