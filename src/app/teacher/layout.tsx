import type { Metadata } from "next";
import { PortalLayout } from "@/components/layout/portal-layout";

export const metadata: Metadata = {
  title: { default: "Teacher", template: "%s · Teacher | Tekzow Academy" },
  robots: { index: false, follow: false },
};

export default function TeacherLayout({ children }: LayoutProps<"/teacher">) {
  return <PortalLayout portal="teacher">{children}</PortalLayout>;
}
