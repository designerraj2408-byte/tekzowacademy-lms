import Image from "next/image";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main id="main" className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center sm:py-24">
      <Image src="/brand/illustrations/not-found.webp" alt="" width={320} height={240} priority className="animate-float mb-4 h-auto w-64 sm:w-80" />
      <p className="text-sm font-semibold text-brand-blue-deep">404</p>
      <h1 className="mt-2 text-2xl font-semibold">Page not found</h1>
      <p className="mt-2 text-sm text-muted-foreground">The page you&rsquo;re looking for doesn&rsquo;t exist or has moved.</p>
      <Link href="/" className={`${buttonVariants()} mt-6`}>
        Back to home
      </Link>
    </main>
  );
}
