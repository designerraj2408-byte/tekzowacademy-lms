import type { Metadata } from "next";
import { PortalLayout } from "@/components/layout/portal-layout";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin | Tekzow Academy" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <PortalLayout portal="admin">{children}</PortalLayout>;
}
