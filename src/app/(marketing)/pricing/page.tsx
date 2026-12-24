import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Award, BadgePercent, Briefcase, CalendarClock, Crown, Hammer, MonitorPlay, Receipt, Users } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { CourseCard } from "@/features/courses/components/course-card";
import { PageHero } from "@/features/marketing/components/page-hero";
import { Container, CtaBanner, FeatureTile, SectionTitle } from "@/features/marketing/components/section-parts";
import { getFeaturedCourses } from "@/features/marketing/queries";
import { STATS } from "@/features/marketing/site-content";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Pricing",
  description: "How course pricing, access and coupons work at Tekzow Academy.",
  alternates: { canonical: "/pricing" },
};

const WHY = [
  { icon: MonitorPlay, title: "Live & Recorded", body: "Learn live, or watch lessons at your own pace." },
  { icon: Hammer, title: "Hands-on Projects", body: "Work on practical projects and build a portfolio." },
  { icon: Users, title: "Mentor Support", body: "Ask questions and get feedback on your work." },
  { icon: Award, title: "Certificates", body: "Earn a verifiable certificate for each course." },
  { icon: Briefcase, title: "Career Support", body: "Guidance for resumes, portfolios and interviews." },
];

const POINTS = [
  { icon: Receipt, title: "Priced per course", body: "Each course page shows its current price before you enrol. You pay only for the courses you choose." },
  { icon: CalendarClock, title: "Clear access period", body: "Every course states whether access is lifetime or for a fixed number of days." },
  { icon: BadgePercent, title: "Coupons at checkout", body: "If you have a valid coupon code, apply it at checkout to see the discounted amount before paying." },
];

export default function PricingPage() {
  return (
    <>
      <PageHero
        crumbs={[{ label: "Home", href: "/" }, { label: "Pricing" }]}
        eyebrow="Simple Pricing"
        title="Unlock More"
        accent="Courses"
        description="Pay only for the courses you choose. Gain new skills, work on real projects and move your career forward."
        cutout={{ src: "/brand/art/student-thumbs-up.webp", width: 960, height: 1200 }}
        aside={
          <ul className="grid gap-3 rounded-2xl bg-white p-5 shadow-elevated">
            <li className="flex items-center gap-2 text-sm font-bold text-brand-navy-deep"><Crown className="size-5 fill-amber-400 text-amber-500" aria-hidden="true" />In every course</li>
            {WHY.slice(0, 4).map((w) => <li key={w.title} className="flex items-center gap-2.5 text-sm font-medium text-[#41507a]"><w.icon className="size-4 text-brand-blue" aria-hidden="true" />{w.title}</li>)}
          </ul>
        }
      >
        <Link href="/courses" className={cn(buttonVariants({ size: "lg" }), "shine h-12 rounded-full px-7")}>Browse courses <ArrowRight aria-hidden="true" /></Link>
      </PageHero>
      <section aria-label="What's included" className="py-14 sm:py-20">
        <Container>
          <SectionTitle title="What You Get With" accent="Every Course" align="center" />
          <ul className="stagger mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">{WHY.map((w) => <FeatureTile key={w.title} {...w} />)}</ul>
        </Container>
      </section>
      <section aria-label="How pricing works" className="bg-gradient-to-r from-[#dcebff] via-[#eaf4ff] to-[#dcebff] py-14 sm:py-16">
        <Container>
          <SectionTitle title="How" accent="Pricing Works" align="center" />
          <div className="stagger mt-8 grid gap-5 md:grid-cols-3">
            {POINTS.map((p, i) => (
              <div key={p.title} className={cn("surface p-7", i === 1 && "border-transparent bg-gradient-to-br from-[#04103f] to-[#0a3fb0] text-white shadow-elevated md:-my-3 md:py-10")}>
                <span className={cn("grid size-12 place-items-center rounded-xl", i === 1 ? "bg-white/20" : "bg-accent text-brand-blue")}><p.icon className="size-6" strokeWidth={1.75} aria-hidden="true" /></span>
                <h2 className={cn("mt-5 text-lg font-bold", i !== 1 && "text-brand-navy-deep")}>{p.title}</h2>
                <p className={cn("mt-2 text-sm leading-relaxed", i === 1 ? "text-white/90" : "text-muted-foreground")}>{p.body}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>
      <Container className="py-14">
        <dl className="grid grid-cols-2 gap-y-6 text-center lg:grid-cols-4 lg:divide-x">
          {STATS.map((s) => (
            <div key={s.label} className="flex flex-col-reverse px-3"><dt className="text-sm text-muted-foreground">{s.label}</dt><dd className="text-[1.75rem] font-bold text-brand-blue">{s.value}</dd></div>
          ))}
        </dl>
      </Container>
      <Suspense fallback={null}><Latest /></Suspense>
      <CtaBanner className="pt-6" title="Need Help Choosing?" description="Tell us your goal and we'll suggest the right course for you." primary={{ href: "/contact?type=meeting", label: "Book a meeting" }} secondary={{ href: "/learning-paths", label: "See learning paths" }} />
    </>
  );
}

async function Latest() {
  const courses = await getFeaturedCourses(3);
  if (!courses.length) return null;
  return (
    <section aria-label="Latest courses" className="pb-14">
      <Container>
        <SectionTitle title="Latest" accent="Courses" link={{ href: "/courses", label: "View all courses" }} />
        <div className="stagger mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{courses.map((c) => <CourseCard key={c.id} course={c} />)}</div>
      </Container>
    </section>
  );
}
