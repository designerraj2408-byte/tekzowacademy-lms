import type { Metadata } from "next";
import { PortalLayout } from "@/components/layout/portal-layout";

export const metadata: Metadata = {
  title: { default: "Student", template: "%s · Student | Tekzow Academy" },
  robots: { index: false, follow: false },
};

export default function StudentLayout({ children }: LayoutProps<"/student">) {
  return <PortalLayout portal="student">{children}</PortalLayout>;
}
