import {
  Award,
  BarChart3,
  Bookmark,
  BookOpen,
  ClipboardCheck,
  ClipboardList,
  CreditCard,
  FileQuestion,
  FolderKanban,
  LayoutDashboard,
  LifeBuoy,
  ScrollText,
  Settings,
  ShoppingCart,
  Tags,
  TicketPercent,
  User,
  Users,
  Video,
  type LucideIcon,
} from "lucide-react";
import type { Portal } from "@/lib/permissions/roles";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Built in a later phase; shown but marked "Soon". */
  comingSoon?: boolean;
};

export const PORTAL_NAV: Record<Portal, { title: string; items: NavItem[] }> = {
  student: {
    title: "Student",
    items: [
      { label: "Dashboard", href: "/student/dashboard", icon: LayoutDashboard },
      { label: "My Courses", href: "/student/courses", icon: BookOpen, comingSoon: true },
      { label: "Live Classes", href: "/student/live-classes", icon: Video, comingSoon: true },
      { label: "Assignments", href: "/student/assignments", icon: ClipboardList, comingSoon: true },
      { label: "Quizzes", href: "/student/quizzes", icon: FileQuestion, comingSoon: true },
      { label: "Certificates", href: "/student/certificates", icon: Award, comingSoon: true },
      { label: "Bookmarks", href: "/student/bookmarks", icon: Bookmark, comingSoon: true },
      { label: "My Plans", href: "/student/plans", icon: CreditCard, comingSoon: true },
      { label: "Profile", href: "/student/profile", icon: User, comingSoon: true },
      { label: "Support", href: "/student/support", icon: LifeBuoy, comingSoon: true },
    ],
  },
  teacher: {
    title: "Teacher",
    items: [
      { label: "Dashboard", href: "/teacher/dashboard", icon: LayoutDashboard },
      { label: "Courses", href: "/teacher/courses", icon: FolderKanban, comingSoon: true },
      { label: "Students", href: "/teacher/students", icon: Users, comingSoon: true },
      { label: "Submissions", href: "/teacher/submissions", icon: ClipboardCheck, comingSoon: true },
      { label: "Live Classes", href: "/teacher/live-classes", icon: Video, comingSoon: true },
    ],
  },
  admin: {
    title: "Admin",
    items: [
      { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
      { label: "Users", href: "/admin/users", icon: Users, comingSoon: true },
      { label: "Courses", href: "/admin/courses", icon: BookOpen, comingSoon: true },
      { label: "Categories", href: "/admin/categories", icon: Tags, comingSoon: true },
      { label: "Orders", href: "/admin/orders", icon: ShoppingCart, comingSoon: true },
      { label: "Coupons", href: "/admin/coupons", icon: TicketPercent, comingSoon: true },
      { label: "Reports", href: "/admin/reports", icon: BarChart3, comingSoon: true },
      { label: "Audit Logs", href: "/admin/audit-logs", icon: ScrollText, comingSoon: true },
      { label: "Settings", href: "/admin/settings", icon: Settings, comingSoon: true },
    ],
  },
};
