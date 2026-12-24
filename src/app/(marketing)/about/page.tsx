import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, BadgeCheck, BookOpen, Briefcase, ClipboardCheck, Eye, Lightbulb, ShieldCheck, Target, TrendingUp, UserCheck, Users } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { PageHero } from "@/features/marketing/components/page-hero";
import { InstructorsSection, StoriesSection } from "@/features/marketing/components/people-sections";
import { Container, CtaBanner, IconColumns, SectionTitle } from "@/features/marketing/components/section-parts";
import { PARTNERS, STATS } from "@/features/marketing/site-content";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "About us",
  description: "Tekzow Academy equips students with in-demand skills through expert-led courses, hands-on training and industry-relevant infrastructure.",
  alternates: { canonical: "/about" },
};

const VALUES = [
  { icon: Lightbulb, title: "Practical Learning", body: "Real projects, real problems, real skills that translate to work." },
  { icon: Users, title: "Learner First", body: "Guidance and mentorship that put your growth at the centre." },
  { icon: ShieldCheck, title: "Quality & Trust", body: "Honest course information and certificates anyone can verify." },
  { icon: TrendingUp, title: "Career Growth", body: "Industry-ready training and support at every step." },
];

const APPROACH = [
  { icon: BookOpen, title: "Hands-on Projects", body: "Build with the tools used in the industry" },
  { icon: UserCheck, title: "Expert Mentorship", body: "Learn from experienced trainers" },
  { icon: ClipboardCheck, title: "Industry Curriculum", body: "Skills that employers ask for" },
  { icon: Briefcase, title: "Career Support", body: "Resume, interview and job guidance" },
];

export default function AboutPage() {
  return (
    <>
      <PageHero
        crumbs={[{ label: "Home", href: "/" }, { label: "About us" }]}
        eyebrow="About Tekzow Academy"
        title="Building Future-Ready Professionals Through"
        accent="Practical Learning"
        description="Tekzow Academy equips students with in-demand skills through expert-led courses, hands-on training and industry-relevant infrastructure."
        photo="/brand/home/campus.webp"
      >
        <Link href="/courses" className={cn(buttonVariants({ size: "lg" }), "shine h-12 rounded-full px-7")}>Explore courses <ArrowRight aria-hidden="true" /></Link>
        <Link href="/contact" className={cn(buttonVariants({ size: "lg", variant: "outline" }), "h-12 rounded-full px-7")}>Talk to us</Link>
      </PageHero>

      <section aria-labelledby="story-title" className="bg-white py-14 sm:py-20">
        <Container className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div className="relative pb-10 sm:pr-10">
            <Image src="/brand/photos/student-group.webp" alt="Students working together around a laptop" width={1200} height={800} sizes="(min-width: 1024px) 560px, 100vw" className="aspect-[16/11] w-full rounded-3xl object-cover shadow-card" />
            <div className="absolute right-0 bottom-0 flex gap-3">
              <Image src="/brand/why-1.png" alt="Tekzow Academy classroom training" width={340} height={349} className="size-28 rounded-2xl object-cover ring-4 ring-white sm:size-36" />
              <Image src="/brand/about.png" alt="Students in a hands-on lab" width={362} height={365} className="size-28 rounded-2xl object-cover ring-4 ring-white sm:size-36" />
            </div>
          </div>
          <div>
            <SectionTitle id="story-title" eyebrow="Our story" title="A Journey Built on" accent="Real Skills & Real Impact" />
            <p className="mt-4 leading-relaxed text-muted-foreground">
              From Full Stack Development to Ethical Hacking, Digital Marketing to Graphic Design, we help learners unlock their full potential
              and bridge the gap between learning and employment.
            </p>
            <p className="mt-3 leading-relaxed text-muted-foreground">
              Our certification programmes and free market-trend workshops keep students ahead in an evolving job market.
            </p>
            <p className="mt-4 flex items-center gap-2 text-sm font-semibold text-brand-navy-deep"><BadgeCheck className="size-5 text-brand-blue" aria-hidden="true" /> ISO certified</p>
            <dl className="surface mt-6 grid grid-cols-2 gap-y-5 p-5 sm:grid-cols-4 sm:divide-x">
              {STATS.map((s, i) => {
                const Icon = [Users, BookOpen, UserCheck, TrendingUp][i % 4];
                return (
                  <div key={s.label} className="flex flex-col items-center px-2 text-center">
                    <dt className="order-3 mt-0.5 text-xs text-muted-foreground">{s.label}</dt>
                    <Icon className="order-1 size-6 text-brand-blue" strokeWidth={1.75} aria-hidden="true" />
                    <dd className="order-2 mt-2 text-xl font-bold text-brand-navy-deep">{s.value}</dd>
                  </div>
                );
              })}
            </dl>
          </div>
        </Container>
      </section>

      <section aria-label="Mission, vision and values" className="py-14 sm:py-16">
        <Container className="grid items-center gap-10 lg:grid-cols-[1fr_1.15fr] lg:gap-12">
          <div className="grid gap-6 rounded-3xl bg-gradient-to-br from-[#dcebff] to-[#eef6ff] p-6 sm:grid-cols-2 sm:gap-0 sm:divide-x sm:divide-[#b9d6fa] sm:py-8">
            {[
              { icon: Target, title: "Our Mission", body: "To bridge the gap between education and industry with job-ready skills, practical experience and dependable career support." },
              { icon: Eye, title: "Our Vision", body: "To be a trusted learning platform where every learner can build, innovate and succeed in the digital world." },
            ].map((m) => (
              <div key={m.title} className="sm:px-5 sm:first:pl-1 sm:last:pr-1">
                <span className="bg-brand-gradient grid size-14 place-items-center rounded-full text-white"><m.icon className="size-7" strokeWidth={1.75} aria-hidden="true" /></span>
                <h2 className="mt-4 text-xl font-bold text-brand-navy-deep">{m.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-[#41507a]">{m.body}</p>
              </div>
            ))}
          </div>
          <div>
            <SectionTitle id="values-title" title="Our" accent="Core Values" />
            <IconColumns items={VALUES} className="mt-7" />
          </div>
        </Container>
      </section>

      <section aria-labelledby="approach-title" className="border-t bg-white py-14 sm:py-16">
        <Container className="grid items-center gap-10 lg:grid-cols-[1.35fr_1fr] lg:gap-12">
          <div>
            <SectionTitle id="approach-title" title="Our" accent="Learning Approach" description="Learn by doing, with guidance at every step." />
            <IconColumns items={APPROACH} className="mt-8" />
          </div>
          <Image src="/brand/home/study-flatlay.webp" alt="A learner taking notes during an online class" width={1100} height={825} sizes="(min-width: 1024px) 480px, 100vw" className="aspect-[16/10] w-full rounded-3xl object-cover shadow-card" />
        </Container>
      </section>

      <Suspense fallback={null}><InstructorsSection title="Meet Our" accent="Expert Team" description="Learn from people who teach and practise what they know." /></Suspense>
      <Suspense fallback={null}><StoriesSection title="Success" accent="Stories" /></Suspense>

      <section aria-labelledby="partners-title" className="border-t bg-white py-12">
        <Container>
          <h2 id="partners-title" className="text-center text-lg font-bold text-brand-navy-deep">Our partners</h2>
          <ul className="mt-6 grid grid-cols-3 items-center gap-4 sm:grid-cols-4 lg:grid-cols-6">
            {PARTNERS.map((p) => (
              <li key={p.src} className="flex justify-center"><Image src={p.src} alt={p.name} width={300} height={300} className="h-20 w-auto object-contain" /></li>
            ))}
          </ul>
        </Container>
      </section>
      <CtaBanner className="pt-14" title="Start Your Learning Journey Today" description="Join Tekzow Academy and learn the skills that power your future." primary={{ href: "/courses", label: "Explore courses" }} secondary={{ href: "/contact", label: "Talk to an advisor" }} />
    </>
  );
}
