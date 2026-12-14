import { BrandMark } from "@/components/layout/brand-mark";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="relative hidden flex-col justify-between bg-brand-navy p-10 text-white lg:flex">
        <BrandMark inverted />
        <div className="max-w-md">
          <p className="text-sm font-medium tracking-wide text-brand-cyan uppercase">Tekzow Academy</p>
          <p className="mt-3 text-3xl leading-tight font-semibold">Learn. Build. Get Hired.</p>
          <p className="mt-4 text-base text-white/70">
            Structured courses, hands-on projects and mentor support, all in one place.
          </p>
        </div>
        <p className="text-xs text-white/50">&copy; {"2026"} Tekzow Academy</p>
      </aside>
      <main id="main" className="flex flex-col items-center justify-center px-4 py-10 sm:px-8">
        <div className="mb-8 lg:hidden">
          <BrandMark />
        </div>
        <div className="w-full max-w-sm">{children}</div>
      </main>
    </div>
  );
}
