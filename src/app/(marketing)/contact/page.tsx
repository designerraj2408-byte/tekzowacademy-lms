import type { Metadata } from "next";
import { Suspense } from "react";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { ContactForm } from "@/features/contact/contact-form";
import { getSiteSettings } from "@/features/settings/queries";

export const metadata: Metadata = { title: "Contact us", description: "Talk to Tekzow Academy about courses, admissions and partnerships." };

export default function ContactPage() {
  return (
    <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1fr_360px]">
      <div>
        <p className="text-xs font-semibold tracking-[0.2em] text-brand-blue-deep uppercase">Contact</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-brand-navy sm:text-4xl">We&apos;d love to hear from you</h1>
        <p className="mt-2 text-muted-foreground">Questions about a course, admissions or a partnership? Send us a message.</p>
        <div className="mt-8 rounded-2xl border bg-card p-6">
          <Suspense fallback={<div className="h-80 animate-pulse rounded-xl bg-muted" />}>
            <ContactForm />
          </Suspense>
        </div>
      </div>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-muted" aria-hidden="true" />}>
        <ContactDetails />
      </Suspense>
    </div>
  );
}

async function ContactDetails() {
  const { contact: c } = await getSiteSettings();
  const items = [
    { icon: Phone, label: "24/7 support", value: c.phone, href: `tel:${c.phone.replace(/\s/g, "")}` },
    { icon: MessageCircle, label: "WhatsApp", value: "Chat with us", href: `https://wa.me/${c.whatsapp}` },
    { icon: Mail, label: "Email", value: c.email, href: `mailto:${c.email}` },
    { icon: MapPin, label: "Location", value: c.address },
  ];
  return (
    <aside className="grid content-start gap-3 rounded-2xl bg-brand-navy p-6 text-white">
      {items.map((i) => (
        <div key={i.label} className="flex items-start gap-3 rounded-xl bg-white/5 p-4">
          <i.icon className="mt-0.5 size-5 text-brand-cyan" aria-hidden="true" />
          <div>
            <p className="text-xs text-white/60">{i.label}</p>
            {i.href ? (
              <a href={i.href} className="font-medium hover:underline" {...(i.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{i.value}</a>
            ) : (
              <p className="font-medium">{i.value}</p>
            )}
          </div>
        </div>
      ))}
    </aside>
  );
}
