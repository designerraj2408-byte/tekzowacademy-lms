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
  Megaphone,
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
  Star,
  Inbox,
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
      { label: "My Courses", href: "/student/courses", icon: BookOpen },
      { label: "Live Classes", href: "/student/live-classes", icon: Video },
      { label: "Assignments", href: "/student/assignments", icon: ClipboardList },
      { label: "Quizzes", href: "/student/quizzes", icon: FileQuestion },
      { label: "Certificates", href: "/student/certificates", icon: Award },
      { label: "Bookmarks", href: "/student/bookmarks", icon: Bookmark },
      { label: "My Plans", href: "/student/plans", icon: CreditCard },
      { label: "Profile", href: "/student/profile", icon: User },
      { label: "Support", href: "/student/support", icon: LifeBuoy },
    ],
  },
  teacher: {
    title: "Teacher",
    items: [
      { label: "Dashboard", href: "/teacher/dashboard", icon: LayoutDashboard },
      { label: "Courses", href: "/teacher/courses", icon: FolderKanban },
      { label: "Students", href: "/teacher/students", icon: Users },
      { label: "Submissions", href: "/teacher/submissions", icon: ClipboardCheck },
      { label: "Live Classes", href: "/teacher/live-classes", icon: Video },
    ],
  },
  admin: {
    title: "Admin",
    items: [
      { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
      { label: "Users", href: "/admin/users", icon: Users },
      { label: "Course reviews", href: "/admin/reviews", icon: ClipboardCheck },
      { label: "Courses", href: "/admin/courses", icon: BookOpen },
      { label: "Categories", href: "/admin/categories", icon: Tags },
      { label: "Orders", href: "/admin/orders", icon: ShoppingCart },
      { label: "Coupons", href: "/admin/coupons", icon: TicketPercent },
      { label: "Certificates", href: "/admin/certificates", icon: Award },
      { label: "Student ratings", href: "/admin/ratings", icon: Star },
      { label: "Support", href: "/admin/support", icon: LifeBuoy },
      { label: "Messages", href: "/admin/messages", icon: Inbox },
      { label: "Reports", href: "/admin/reports", icon: BarChart3 },
      { label: "Announcements", href: "/admin/announcements", icon: Megaphone },
      { label: "Audit Logs", href: "/admin/audit-logs", icon: ScrollText },
      { label: "Settings", href: "/admin/settings", icon: Settings },
    ],
  },
};
