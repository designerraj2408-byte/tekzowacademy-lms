import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, CheckCircle2 } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { PARTNERS, STATS, WHY_CHOOSE } from "@/features/marketing/site-content";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "About us",
  description: "Tekzow Academy equips students with in-demand skills through expert-led courses, hands-on training and industry-relevant infrastructure.",
};

export default function AboutPage() {
  return (
    <>
      <section className="bg-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2">
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-brand-blue-deep uppercase">Who we are</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-brand-navy sm:text-4xl">Tekzow Academy: empowering future innovators</h1>
            <p className="mt-4 text-muted-foreground">
              Tekzow Academy equips students with in-demand skills through expert-led courses, hands-on training and industry-relevant
              infrastructure. From Full Stack Development to Ethical Hacking, Digital Marketing to Graphic Design, we push boundaries and help
              learners unlock their full potential.
            </p>
            <p className="mt-3 text-muted-foreground">
              With a strong commitment to career growth, we bridge the gap between learning and employment. Our certification programmes and
              free market-trend workshops keep students ahead in an evolving job market and make them industry-ready professionals.
            </p>
            <p className="mt-5 flex items-center gap-2 font-semibold"><BadgeCheck className="size-5 text-brand-blue-deep" aria-hidden="true" /> ISO certified</p>
          </div>
          <div className="grid grid-cols-5 gap-4">
            <Image src="/brand/why-1.png" alt="Tekzow Academy classroom training" width={340} height={349} className="col-span-3 h-full w-full rounded-2xl object-cover" priority />
            <Image src="/brand/why-2.png" alt="Students at a Tekzow workshop" width={267} height={198} className="col-span-2 self-end rounded-2xl object-cover" />
          </div>
        </div>
      </section>
      <section aria-label="Tekzow Academy in numbers" className="bg-brand-navy py-12 text-white">
        <dl className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-4 text-center sm:px-6 lg:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.label}>
              <dt className="sr-only">{s.label}</dt>
              <dd className="text-3xl font-bold text-brand-cyan">{s.value}</dd>
              <dd className="mt-1 text-sm text-white/75">{s.label}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="py-14">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-2">
          <Image src="/brand/about.png" alt="Students in a hands-on lab" width={362} height={365} className="mx-auto h-auto w-full max-w-sm rounded-2xl" />
          <div>
            <h2 className="text-2xl font-bold text-brand-navy">Why learners choose us</h2>
            <ul className="mt-5 grid gap-3">
              {WHY_CHOOSE.map((w) => (
                <li key={w} className="flex items-center gap-2 font-medium"><CheckCircle2 className="size-5 text-brand-blue-deep" aria-hidden="true" />{w}</li>
              ))}
            </ul>
            <Link href="/courses" className={cn(buttonVariants({ size: "lg" }), "mt-8 h-11 px-5")}>Find your course</Link>
          </div>
        </div>
      </section>
      <section aria-labelledby="partners-title" className="border-t bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 id="partners-title" className="text-center text-lg font-semibold text-brand-navy">Our partners</h2>
          <ul className="mt-6 grid grid-cols-3 items-center gap-4 sm:grid-cols-4 lg:grid-cols-6">
            {PARTNERS.map((p) => (
              <li key={p.src} className="flex justify-center"><Image src={p.src} alt={p.name} width={300} height={300} className="h-20 w-auto object-contain" /></li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
