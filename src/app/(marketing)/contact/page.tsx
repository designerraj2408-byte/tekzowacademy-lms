import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Award, CalendarCheck, CalendarDays, Headset, Mail, MapPin, MessageCircle, Navigation, Phone, Wallet } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { ContactForm } from "@/features/contact/contact-form";
import { PageHero } from "@/features/marketing/components/page-hero";
import { ArrowDot, Container, CtaBanner, SectionTitle } from "@/features/marketing/components/section-parts";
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
        cutout={{ src: "/brand/art/student-laptop.webp", width: 1200, height: 800 }}
        extra={
          <ul className="flex flex-wrap gap-x-7 gap-y-4">
            {POINTS.map((p) => (
              <li key={p.title} className="flex items-center gap-3">
                <span className="grid size-11 place-items-center rounded-full bg-white text-brand-blue shadow-card"><p.icon className="size-5" aria-hidden="true" /></span>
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
      <section aria-labelledby="topics-title" className="bg-white py-14 sm:py-16">
        <Container>
          <SectionTitle id="topics-title" title="Frequently Asked" accent="Questions" link={{ href: "/help", label: "Visit help centre" }} />
          <ul className="stagger mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {TOPICS.map((t) => (
              <li key={t.title}>
                <Link href={t.href as never} className="group surface hover-lift flex h-full items-center gap-3.5 p-5">
                  <span className="grid size-12 shrink-0 place-items-center rounded-full bg-accent text-brand-blue"><t.icon className="size-6" strokeWidth={1.75} aria-hidden="true" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-brand-navy-deep">{t.title}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">{t.body}</span>
                  </span>
                  <ArrowDot />
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>
      <CtaBanner className="pt-14" title="Not Sure Where to Start?" description="Browse the courses, or read the answers most students look for." primary={{ href: "/courses", label: "Explore courses" }} secondary={{ href: "/help#faq", label: "Read FAQs" }} />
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
    </aside>
  );
}

async function Visit() {
  const { contact: c } = await getSiteSettings();
  return (
    <section aria-labelledby="visit-title" className="surface grid items-center gap-6 overflow-hidden bg-gradient-to-br from-white to-[#e3f0ff] p-6 md:grid-cols-[1fr_1.1fr] md:p-8">
      <div>
        <h2 id="visit-title" className="text-xl font-bold text-brand-navy-deep">Visit Our Academy</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Meet our team and see our learning environment. Call before you visit so someone is there to help you.</p>
        <p className="mt-4 flex items-start gap-2 text-sm font-medium text-brand-navy-deep"><MapPin className="mt-0.5 size-4 shrink-0 text-brand-blue" aria-hidden="true" />{c.address}</p>
        <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Tekzow Academy, ${c.address}`)}`} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ size: "lg" }), "mt-6 rounded-full")}>
          <Navigation aria-hidden="true" /> Get directions <ArrowRight aria-hidden="true" />
        </a>
      </div>
      <Image src="/brand/why-1.png" alt="A Tekzow Academy classroom session" width={340} height={349} className="h-64 w-full rounded-2xl object-cover" />
    </section>
  );
}
