import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, BadgeCheck, BookOpen, Briefcase, ClipboardCheck, Eye, Globe, Lightbulb, ShieldCheck, Target, TrendingUp, UserCheck, Users } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { PageHero } from "@/features/marketing/components/page-hero";
import { InstructorsSection, StoriesSection } from "@/features/marketing/components/people-sections";
import { Container, CtaBanner, FeatureStrip, FeatureTile, SectionTitle } from "@/features/marketing/components/section-parts";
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
        cutout={{ src: "/brand/art/student-books.webp", width: 960, height: 1200 }}
      >
        <Link href="/courses" className={cn(buttonVariants({ size: "lg" }), "shine h-12 rounded-full px-7")}>Explore courses <ArrowRight aria-hidden="true" /></Link>
        <Link href="/contact" className={cn(buttonVariants({ size: "lg", variant: "outline" }), "h-12 rounded-full px-7")}>Talk to us</Link>
      </PageHero>

      <section aria-labelledby="story-title" className="bg-white py-14 sm:py-20">
        <Container className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div className="grid grid-cols-5 gap-4">
            <Image src="/brand/why-1.png" alt="Tekzow Academy classroom training" width={340} height={349} className="col-span-3 h-full w-full rounded-2xl object-cover" />
            <div className="col-span-2 grid gap-4">
              <Image src="/brand/about.png" alt="Students in a hands-on lab" width={362} height={365} className="aspect-square w-full rounded-2xl object-cover" />
              <Image src="/brand/why-2.png" alt="Students at a Tekzow workshop" width={267} height={198} className="w-full rounded-2xl object-cover" />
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
            <dl className="mt-6 grid grid-cols-2 gap-5 sm:grid-cols-4">
              {STATS.map((s) => (
                <div key={s.label} className="flex flex-col-reverse justify-end border-l-2 border-brand-blue/25 pl-3">
                  <dt className="text-xs text-muted-foreground">{s.label}</dt>
                  <dd className="text-xl font-bold text-brand-navy-deep">{s.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Container>
      </section>

      <section aria-label="Mission and vision" className="pt-14 sm:pt-20">
        <Container className="grid gap-5 md:grid-cols-2">
          {[
            { icon: Target, title: "Our Mission", body: "To bridge the gap between education and industry with job-ready skills, practical experience and dependable career support." },
            { icon: Eye, title: "Our Vision", body: "To be a trusted learning platform where every learner can build, innovate and succeed in the digital world." },
          ].map((m) => (
            <div key={m.title} className="surface relative flex items-start gap-5 overflow-hidden bg-gradient-to-br from-white to-[#e3f0ff] p-7">
              <span className="bg-brand-gradient grid size-16 shrink-0 place-items-center rounded-full text-white"><m.icon className="size-8" strokeWidth={1.75} aria-hidden="true" /></span>
              <div>
                <h2 className="text-xl font-bold text-brand-navy-deep">{m.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{m.body}</p>
              </div>
              <Globe className="absolute -right-8 -bottom-8 size-32 text-brand-blue/[0.07]" aria-hidden="true" />
            </div>
          ))}
        </Container>
      </section>

      <section aria-labelledby="values-title" className="py-14 sm:py-20">
        <Container>
          <SectionTitle id="values-title" title="Our" accent="Core Values" align="center" />
          <ul className="stagger mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{VALUES.map((v) => <FeatureTile key={v.title} {...v} />)}</ul>
          <div className="mt-14">
            <SectionTitle title="Our" accent="Learning Approach" align="center" />
            <FeatureStrip items={APPROACH} className="mt-8" />
          </div>
        </Container>
      </section>

      <Suspense fallback={null}><InstructorsSection title="Our" accent="Expert Team" className="bg-white" /></Suspense>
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
