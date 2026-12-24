import Link from "next/link";
import { Bell, CreditCard, GraduationCap, LifeBuoy, Lock, User } from "lucide-react";
import { PageBanner, PageHeader } from "@/components/layout/dashboard-parts";
import { InstructorProfileForm, PasswordForm, ProfileForm } from "@/features/profile/components/profile-forms";
import { Card } from "@/features/teaching/components/form-kit";
import { requirePortal } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { Portal } from "@/lib/permissions/roles";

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
        <PageBanner crumb="Settings" title="Manage Your Profile &" accent="Preferences" description="Keep your details up to date and your account secure." art="/brand/art/student-laptop.webp" />
      ) : (
        <PageHeader title="Profile & settings" description="Your personal details, time zone and password." />
      )}
      <div className="grid items-start gap-6 lg:grid-cols-[17rem_minmax(0,1fr)]">
        <nav aria-label="Settings" className="surface p-2">
          <ul className="grid gap-1">
            {menu.map((m) => (
              <li key={m.label}>
                <Link href={m.href as never} className="group flex items-center gap-3 rounded-xl p-2.5 transition-colors hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none">
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-brand-blue group-hover:bg-white"><m.icon className="size-5" aria-hidden="true" /></span>
                  <span>
                    <span className="block text-sm font-semibold text-brand-navy-deep">{m.label}</span>
                    <span className="block text-xs text-muted-foreground">{m.text}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="grid min-w-0 gap-5">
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
    </>
  );
}
