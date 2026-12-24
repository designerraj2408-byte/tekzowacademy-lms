import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Award, CalendarCheck, CalendarDays, Headset, Mail, MapPin, MessageCircle, Navigation, Phone, Wallet } from "lucide-react";
import { FooterSocial } from "@/components/layout/site-header";
import { buttonVariants } from "@/components/ui/button";
import { ContactForm } from "@/features/contact/contact-form";
import { PageHero } from "@/features/marketing/components/page-hero";
import { Container, CtaBanner } from "@/features/marketing/components/section-parts";
import { getSiteSettings } from "@/features/settings/queries";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Talk to Tekzow Academy about courses, admissions and partnerships, or request a meeting.",
  alternates: { canonical: "/contact" },
};

const POINTS = [
  { icon: Headset, title: "Quick Support", body: "We're here to help" },
  { icon: CalendarCheck, title: "Book a Meeting", body: "Choose your convenient time" },
  { icon: MessageCircle, title: "Get Answers", body: "Ask us anything" },
];

const TOPICS = [
  { icon: Wallet, title: "Courses & Fees", body: "Course details, pricing and discounts", href: "/pricing" },
  { icon: CalendarDays, title: "Class Schedule", body: "Upcoming live classes and batches", href: "/live-classes" },
  { icon: Award, title: "Certification", body: "Check and verify certificates", href: "/verify" },
  { icon: Headset, title: "Support & Help", body: "Guides, FAQs and support tickets", href: "/help" },
];

export default function ContactPage() {
  return (
    <>
      <PageHero
        crumbs={[{ label: "Home", href: "/" }, { label: "Contact us" }]}
        title="Contact"
        accent="Us"
        description="Let's connect! We're here to answer your questions, guide your learning, and help you get started."
        cutout={{ src: "/brand/art/support-agent.webp", width: 1200, height: 977 }}
        extra={
          <ul className="flex flex-wrap gap-x-4 gap-y-4 xl:flex-nowrap xl:divide-x xl:divide-[#b9d6fa] xl:[&>li:not(:last-child)]:pr-4">
            {POINTS.map((p) => (
              <li key={p.title} className="flex items-center gap-2.5">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-brand-blue shadow-card"><p.icon className="size-5" aria-hidden="true" /></span>
                <span>
                  <span className="block text-sm font-semibold text-brand-navy-deep">{p.title}</span>
                  <span className="block text-xs text-[#41507a]">{p.body}</span>
                </span>
              </li>
            ))}
          </ul>
        }
      />
      <Container className="grid gap-6 py-12 sm:py-16 lg:grid-cols-[22rem_1fr]">
        <Suspense fallback={<div className="h-80 animate-pulse rounded-2xl bg-muted" aria-hidden="true" />}><Details /></Suspense>
        <Suspense fallback={<div className="h-[32rem] animate-pulse rounded-2xl bg-muted" />}><ContactForm /></Suspense>
      </Container>
      <Container className="pb-14">
        <Suspense fallback={null}><Visit /></Suspense>
      </Container>
      <Container className="pb-6">
        <section aria-labelledby="topics-title" className="grid items-center gap-5 rounded-3xl bg-gradient-to-r from-[#dcebff] to-[#eef6ff] p-6 lg:grid-cols-[13rem_1fr]">
          <h2 id="topics-title" className="text-xl leading-tight font-bold text-brand-navy-deep">Frequently Asked <span className="text-brand-blue">Questions</span></h2>
          <ul className="grid gap-y-3 sm:grid-cols-2 xl:grid-cols-4 xl:divide-x xl:divide-[#b9d6fa]">
            {TOPICS.map((t) => (
              <li key={t.title} className="xl:px-3">
                <Link href={t.href as never} className="group flex h-full items-center gap-3 rounded-xl p-2 transition-colors hover:bg-white/70 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-brand-blue"><t.icon className="size-5" strokeWidth={1.75} aria-hidden="true" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-brand-navy-deep">{t.title}</span>
                    <span className="block text-xs text-[#41507a]">{t.body}</span>
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-brand-blue transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </Container>
      <CtaBanner className="pt-14" title="Still Have" accent="Questions?" description="Our team can help you pick a course, a batch and a payment option." primary={{ href: "/contact?type=meeting", label: "Talk to a counsellor" }} secondary={{ href: "/help#faq", label: "Read FAQs" }} />
    </>
  );
}

async function Details() {
  const { contact: c } = await getSiteSettings();
  const items = [
    { icon: Phone, label: "Phone", value: c.phone, href: `tel:${c.phone.replace(/\s/g, "")}` },
    { icon: MessageCircle, label: "WhatsApp", value: "Chat with us", href: `https://wa.me/${c.whatsapp}` },
    { icon: Mail, label: "Email", value: c.email, href: `mailto:${c.email}` },
    { icon: MapPin, label: "Office location", value: c.address },
  ];
  return (
    <aside className="surface self-start p-6">
      <h2 className="text-lg font-bold text-brand-navy-deep">Get in Touch</h2>
      <p className="mt-1 text-sm text-muted-foreground">Have a question? Our team is happy to help.</p>
      <ul className="mt-6 grid gap-5">
        {items.map((i) => (
          <li key={i.label} className="flex items-start gap-3.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-brand-blue"><i.icon className="size-5" aria-hidden="true" /></span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-brand-navy-deep">{i.label}</p>
              {i.href ? (
                <a href={i.href} className="text-sm break-words text-muted-foreground hover:text-brand-blue" {...(i.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{i.value}</a>
              ) : (
                <p className="text-sm text-muted-foreground">{i.value}</p>
              )}
            </div>
          </li>
        ))}
      </ul>
      <FooterSocial light />
    </aside>
  );
}

async function Visit() {
  const { contact: c } = await getSiteSettings();
  return (
    <section aria-labelledby="visit-title" className="grid items-center gap-8 md:grid-cols-2 lg:gap-12">
      <Image src="/brand/why-1.png" alt="A Tekzow Academy classroom session" width={340} height={349} className="h-72 w-full rounded-3xl object-cover shadow-card" />
      <div>
        <h2 id="visit-title" className="text-[1.625rem] font-bold text-brand-navy-deep sm:text-[2rem]">Visit Our <span className="text-brand-blue">Academy</span></h2>
        <p className="mt-2 max-w-lg text-[0.9375rem] leading-relaxed text-muted-foreground">Meet our team and see our learning environment. Call before you visit so someone is there to help you.</p>
        <div className="surface relative isolate mt-5 overflow-hidden p-5">
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(115deg,transparent_46%,#d3e8ff_46%_49%,transparent_49%),linear-gradient(20deg,transparent_60%,#dcecff_60%_63%,transparent_63%),repeating-linear-gradient(90deg,#f0f6ff_0_46px,#fff_46px_50px)]" />
          <p className="flex items-start gap-3 font-medium text-brand-navy-deep"><span className="bg-brand-gradient grid size-11 shrink-0 place-items-center rounded-full text-white"><MapPin className="size-5" aria-hidden="true" /></span><span className="self-center">{c.address}</span></p>
          <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Tekzow Academy, ${c.address}`)}`} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ size: "lg" }), "mt-5 rounded-full")}>
            <Navigation aria-hidden="true" /> Get directions <ArrowRight aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
