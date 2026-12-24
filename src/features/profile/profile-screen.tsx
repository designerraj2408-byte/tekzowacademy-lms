import Link from "next/link";
import { Bell, CreditCard, GraduationCap, LifeBuoy, Lock, LogOut, Mail, User } from "lucide-react";
import { PageBanner, PageHeader, PromoBanner } from "@/components/layout/dashboard-parts";
import { buttonVariants } from "@/components/ui/button";
import { signOutAction } from "@/features/auth/actions";
import { initialsOf } from "@/features/marketing/format";
import { InstructorProfileForm, PasswordForm, ProfileForm } from "@/features/profile/components/profile-forms";
import { Card } from "@/features/teaching/components/form-kit";
import { requirePortal } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { Portal } from "@/lib/permissions/roles";
import { cn } from "@/lib/utils";

const ROLE_NAME: Record<Portal, string> = { student: "Student", teacher: "Instructor", admin: "Admin" };

/** Profile & settings, shared by every portal. */
export async function ProfileScreen({ portal }: { portal: Portal }) {
  const access = await requirePortal(portal, `/${portal}/profile`);
  if (!access.ok) return null;
  const supabase = await createClient();
  const { data: p } = await supabase.from("profiles").select("full_name, phone, timezone, headline, bio, expertise, years_experience").eq("id", access.user.id).single();
  const menu = [
    { icon: User, label: "Profile", text: "Personal information", href: "#profile" },
    ...(portal === "teacher" ? [{ icon: GraduationCap, label: "Public Profile", text: "Your instructor page", href: "#public" }] : []),
    { icon: Lock, label: "Account & Security", text: "Change your password", href: "#security" },
    { icon: Bell, label: "Notifications", text: "See your updates", href: `/${portal}/notifications` },
    ...(portal === "student"
      ? [
          { icon: CreditCard, label: "Orders & Invoices", text: "Your purchases", href: "/student/plans" },
          { icon: LifeBuoy, label: "Help & Support", text: "Raise a ticket", href: "/student/support" },
        ]
      : []),
  ];
  return (
    <>
      {portal === "student" ? (
        <PageBanner crumb="Settings" title="Manage Your Profile &" accent="Preferences" description="Keep your details up to date and your account secure." art="/brand/art/laptop-gear.webp" artKind="object" />
      ) : (
        <PageHeader title="Profile & settings" description="Your personal details, time zone and password." />
      )}
      <div className="grid items-start gap-6 lg:grid-cols-[17rem_minmax(0,1fr)]">
        <nav aria-label="Settings" className="surface p-2">
          <ul className="grid gap-1">
            {menu.map((m) => (
              <li key={m.label}>
                <Link href={m.href as never} className={cn("group flex items-center gap-3 rounded-xl p-2.5 transition-colors focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none", m.href === "#profile" ? "bg-brand-gradient text-white" : "hover:bg-accent")}>
                  <span className={cn("grid size-10 shrink-0 place-items-center rounded-lg", m.href === "#profile" ? "bg-white/20" : "bg-accent text-brand-blue group-hover:bg-white")}><m.icon className="size-5" aria-hidden="true" /></span>
                  <span>
                    <span className={cn("block text-sm font-semibold", m.href !== "#profile" && "text-brand-navy-deep")}>{m.label}</span>
                    <span className={cn("block text-xs", m.href === "#profile" ? "text-white" : "text-muted-foreground")}>{m.text}</span>
                  </span>
                </Link>
              </li>
            ))}
            <li className="mt-1 border-t pt-2">
              <form action={signOutAction}>
                <button type="submit" className="flex w-full items-center gap-3 rounded-xl p-2.5 text-left text-sm font-semibold text-destructive transition-colors hover:bg-destructive/5 focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none">
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-destructive/10"><LogOut className="size-5" aria-hidden="true" /></span>
                  Log out
                </button>
              </form>
            </li>
          </ul>
        </nav>
        <div className="grid min-w-0 gap-5">
          <div className="surface flex flex-wrap items-center gap-5 p-5 sm:p-6">
            <span className="bg-brand-gradient grid size-20 shrink-0 place-items-center rounded-full text-2xl font-bold text-white ring-4 ring-accent" aria-hidden="true">{initialsOf(p?.full_name || access.user.email)}</span>
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 text-xl font-bold text-brand-navy-deep">
                {p?.full_name || "Your account"}
                <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-brand-blue-deep">{ROLE_NAME[portal]}</span>
              </p>
              <p className="mt-1.5 flex items-center gap-2 text-sm break-all text-muted-foreground"><Mail className="size-4 shrink-0 text-brand-blue" aria-hidden="true" />{access.user.email}</p>
            </div>
          </div>
          <div id="profile" className="scroll-mt-24">
            <Card title="Profile Information" description="Your name appears on certificates and to your instructors.">
              <ProfileForm fullName={p?.full_name ?? ""} phone={p?.phone ?? ""} timezone={p?.timezone ?? "Asia/Kolkata"} email={access.user.email} />
            </Card>
          </div>
          {portal === "teacher" ? (
            <div id="public" className="scroll-mt-24">
              <Card title="Public instructor profile" description="Shown on your instructor page and the home page once one of your courses is published.">
                <InstructorProfileForm headline={p?.headline ?? ""} bio={p?.bio ?? ""} expertise={p?.expertise ?? []} years={p?.years_experience ?? null} />
              </Card>
            </div>
          ) : null}
          <div id="security" className="scroll-mt-24">
            <Card title="Account & Security" description="Use at least 8 characters. You'll stay signed in on this device.">
              <PasswordForm />
            </Card>
          </div>
        </div>
      </div>
      {portal === "student" ? (
        <PromoBanner title="Your Learning Profile" text="Your name is printed on your certificates and your time zone sets live class times, so keep both up to date." action={<Link href="/student/progress" className={buttonVariants({ size: "lg" })}>View my progress</Link>} />
      ) : null}
    </>
  );
}
