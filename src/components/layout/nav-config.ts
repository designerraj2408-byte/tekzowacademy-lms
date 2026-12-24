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
  Bell,
  Compass,
  SquarePlus,
  Heart,
  TrendingUp,
  GraduationCap,
  Route,
  Quote,
  CalendarDays,
} from "lucide-react";
import type { Portal } from "@/lib/permissions/roles";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Built in a later phase; shown but marked "Soon". */
  comingSoon?: boolean;
};

export type NavGroup = { label?: string; items: NavItem[] };

export const PORTAL_NAV: Record<Portal, { title: string; groups: NavGroup[] }> = {
  student: {
    title: "Student",
    groups: [
      {
        items: [
          { label: "Dashboard", href: "/student/dashboard", icon: LayoutDashboard },
          { label: "My Courses", href: "/student/courses", icon: BookOpen },
          { label: "Explore Courses", href: "/courses", icon: Compass },
        ],
      },
      {
        label: "Learn",
        items: [
          { label: "Live Classes", href: "/student/live-classes", icon: Video },
          { label: "Assignments", href: "/student/assignments", icon: ClipboardList },
          { label: "Quizzes", href: "/student/quizzes", icon: FileQuestion },
          { label: "Certificates", href: "/student/certificates", icon: Award },
          { label: "Learning Paths", href: "/student/learning-paths", icon: Route },
          { label: "Learning Progress", href: "/student/progress", icon: TrendingUp },
          { label: "Bookmarks", href: "/student/bookmarks", icon: Bookmark },
          { label: "Wishlist", href: "/student/wishlist", icon: Heart },
        ],
      },
      {
        label: "Account",
        items: [
          { label: "Notifications", href: "/student/notifications", icon: Bell },
          { label: "Orders & invoices", href: "/student/plans", icon: CreditCard },
          { label: "Help & support", href: "/student/support", icon: LifeBuoy },
          { label: "Profile & settings", href: "/student/profile", icon: User },
        ],
      },
    ],
  },
  teacher: {
    title: "Instructor",
    groups: [
      {
        items: [
          { label: "Overview", href: "/teacher/dashboard", icon: LayoutDashboard },
          { label: "My Courses", href: "/teacher/courses", icon: FolderKanban },
          { label: "Create Course", href: "/teacher/courses/new", icon: SquarePlus },
        ],
      },
      {
        label: "Teach",
        items: [
          { label: "Students", href: "/teacher/students", icon: Users },
          { label: "Live Classes", href: "/teacher/live-classes", icon: Video },
          { label: "Submissions", href: "/teacher/submissions", icon: ClipboardCheck },
        ],
      },
      {
        label: "Account",
        items: [
          { label: "Notifications", href: "/teacher/notifications", icon: Bell },
          { label: "Profile & settings", href: "/teacher/profile", icon: User },
        ],
      },
    ],
  },
  admin: {
    title: "Admin",
    groups: [
      {
        items: [
          { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
          { label: "Reports", href: "/admin/reports", icon: BarChart3 },
        ],
      },
      {
        label: "People",
        items: [
          { label: "Users", href: "/admin/users", icon: Users },
          { label: "Instructors", href: "/admin/users?role=teacher", icon: GraduationCap },
          { label: "Help & support", href: "/admin/support", icon: LifeBuoy },
          { label: "Contact messages", href: "/admin/messages", icon: Inbox },
        ],
      },
      {
        label: "Learning",
        items: [
          { label: "Courses", href: "/admin/courses", icon: BookOpen },
          { label: "Course reviews", href: "/admin/reviews", icon: ClipboardCheck },
          { label: "Categories", href: "/admin/categories", icon: Tags },
          { label: "Learning paths", href: "/admin/learning-paths", icon: Route },
          { label: "Live classes", href: "/admin/live-classes", icon: CalendarDays },
          { label: "Certificates", href: "/admin/certificates", icon: Award },
          { label: "Student ratings", href: "/admin/ratings", icon: Star },
        ],
      },
      {
        label: "Payments",
        items: [
          { label: "Orders", href: "/admin/orders", icon: ShoppingCart },
          { label: "Coupons", href: "/admin/coupons", icon: TicketPercent },
        ],
      },
      {
        label: "Platform",
        items: [
          { label: "Announcements", href: "/admin/announcements", icon: Megaphone },
          { label: "Testimonials", href: "/admin/testimonials", icon: Quote },
          { label: "Website & settings", href: "/admin/settings", icon: Settings },
          { label: "Audit log", href: "/admin/audit-logs", icon: ScrollText },
        ],
      },
      {
        label: "Account",
        items: [
          { label: "Notifications", href: "/admin/notifications", icon: Bell },
          { label: "Profile & settings", href: "/admin/profile", icon: User },
        ],
      },
    ],
  },
};

/** Flat list (used by tests and quick lookups). */
export function portalNavItems(portal: Portal): NavItem[] {
  return PORTAL_NAV[portal].groups.flatMap((g) => g.items);
}
