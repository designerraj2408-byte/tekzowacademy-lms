import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BadgeCheck, BookOpen, CircleHelp, CreditCard, LifeBuoy, MonitorPlay, Phone, UserRound, Video } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { buttonVariants } from "@/components/ui/button";
import { PageHero } from "@/features/marketing/components/page-hero";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Help centre",
  description: "Answers about accounts, courses, live classes, payments and certificates at Tekzow Academy.",
  alternates: { canonical: "/help" },
};

const TOPICS = [
  {
    id: "faq", icon: CircleHelp, title: "Frequently asked questions", items: [
      { q: "How do I enrol in a course?", a: "Open any course, choose Enrol now, and sign in or create a free account. Free courses start immediately; paid courses go through secure checkout first." },
      { q: "Are courses available online?", a: "Yes. Every course is available online through your student dashboard on desktop, tablet and mobile." },
      { q: "Do you provide live classes?", a: "Live and hybrid courses include scheduled sessions with your instructor. Upcoming classes appear on your dashboard with a Join button that opens 15 minutes before the start." },
      { q: "Can I access recorded classes?", a: "Recorded lessons are available anytime during your access period, and instructors can share recordings of live sessions after they end." },
      { q: "Are courses suitable for beginners?", a: "Many are. Each course shows its level — Beginner, Intermediate or Advanced — and any prerequisites before you enrol." },
      { q: "Will I receive a certificate?", a: "Yes. When you complete every required lesson you can claim a certificate with a unique ID that anyone can verify on our website." },
      { q: "Can I interact with instructors?", a: "Yes. Ask questions in each lesson's discussion, during live classes, and get feedback on your assignments." },
      { q: "Are assignments and projects included?", a: "Courses include assignments, quizzes and practical projects that your instructors review and grade." },
      { q: "Can I access courses on mobile?", a: "Yes. The platform works in any modern mobile browser, and you can install it on your phone like an app." },
      { q: "How do I contact student support?", a: "Raise a ticket from Help & Support in your dashboard, use the contact form, or call +91 63628 50853." },
    ],
  },
  {
    icon: UserRound, title: "Account & login", items: [
      { q: "I didn't get the confirmation email", a: "Check spam or promotions. You can request a new link by signing up again with the same email, or contact support." },
      { q: "I forgot my password", a: "Use Forgot password on the login page. We'll email you a link to set a new one." },
      { q: "How do I update my name or profile?", a: "Open Profile & settings from the menu in your dashboard." },
    ],
  },
  {
    icon: MonitorPlay, title: "Courses & lessons", items: [
      { q: "Where are my courses?", a: "Go to My Learning in your student dashboard. Continue picks up exactly where you stopped." },
      { q: "Why can't I mark a video complete?", a: "Video lessons unlock “Mark as complete” after you've watched 90% of the video. Skipping ahead isn't counted." },
      { q: "Can I download resources?", a: "Yes. Each lesson's Resources tab has downloadable files when your instructor adds them." },
    ],
  },
  {
    icon: Video, title: "Live classes", items: [
      { q: "When can I join a live class?", a: "The Join button appears 15 minutes before the class starts, on your dashboard and the Live Classes page." },
      { q: "Will there be a recording?", a: "If your instructor shares a recording, it appears on the class in the Past tab after it ends." },
    ],
  },
  {
    icon: CreditCard, title: "Payments & refunds", items: [
      { q: "Which payment methods are accepted?", a: "Checkout uses Razorpay: UPI, cards, net banking and wallets." },
      { q: "Where's my invoice?", a: "Open Orders & invoices in your dashboard." },
      { q: "How do refunds work?", a: "See our refund policy. Write to us with your order number and the team will review it." },
    ],
  },
  {
    icon: BadgeCheck, title: "Certificates", items: [
      { q: "How do I get my certificate?", a: "Complete every required lesson, then claim it from Certificates in your dashboard and download it as PDF." },
      { q: "How can an employer check it?", a: "They can enter the certificate ID on our Verify Certificate page." },
    ],
  },
];

export default function HelpPage() {
  return (
    <>
      <PageHero eyebrow="Help centre" title="How Can We" accent="Help You?" description="Quick answers about your account, courses, live classes, payments and certificates." cutout={{ src: "/brand/art/support-agent.webp", width: 1200, height: 977 }}>
        <Link href="/student/support" className={cn(buttonVariants({ size: "lg" }), "h-12 px-6")}><LifeBuoy aria-hidden="true" /> Raise a support ticket</Link>
        <Link href="/contact" className={cn(buttonVariants({ size: "lg", variant: "outline" }), "h-12 bg-white px-6")}><Phone aria-hidden="true" /> Contact us</Link>
      </PageHero>
      <div className="mx-auto grid max-w-5xl gap-6 px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        {TOPICS.map((t) => (
          <section key={t.title} id={"id" in t ? t.id : undefined} className="surface scroll-mt-24 p-6">
            <h2 className="flex items-center gap-3 text-lg font-semibold text-foreground">
              <span className="grid size-10 place-items-center rounded-xl bg-accent text-brand-blue"><t.icon className="size-5" aria-hidden="true" /></span>
              {t.title}
            </h2>
            <Accordion className="mt-2">
              {t.items.map((f, i) => (
                <AccordionItem key={f.q} value={`${t.title}-${i}`}>
                  <AccordionTrigger className="py-3.5">{f.q}</AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </section>
        ))}
        <Link href="/courses" className="inline-flex items-center gap-1 justify-self-center text-sm font-medium text-brand-blue"><BookOpen className="size-4" aria-hidden="true" /> Browse courses <ArrowRight className="size-4" aria-hidden="true" /></Link>
      </div>
    </>
  );
}
