import { getCurrentUser } from "@/lib/auth/session";
import { getMyNotifications } from "@/features/assessments/queries";
import { NotificationBellClient } from "./notification-bell-client";

/** Server part: loads the latest notifications for the signed-in user (RLS: own rows). */
export async function NotificationBell() {
  const user = await getCurrentUser();
  if (!user) return null;
  const { items, unread } = await getMyNotifications(10);
  return <NotificationBellClient items={items} unread={unread} />;
}
