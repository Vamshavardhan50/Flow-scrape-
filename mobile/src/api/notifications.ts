import apiClient from "./client";

export interface MobileNotification {
  id: string;
  title: string;
  message: string;
  type: "info" | "success" | "warning" | "error";
  read: boolean;
  createdAt: string;
  workflowId?: string | null;
}

export async function fetchNotifications(unreadOnly = false) {
  const res = await apiClient.get<{ notifications: MobileNotification[] }>(
    "/api/mobile/notifications",
    { params: { unreadOnly } },
  );
  return res.data.notifications;
}

export async function markNotificationRead(id: string) {
  await apiClient.patch(`/api/mobile/notifications/${id}/read`);
}

export async function markAllNotificationsRead() {
  await apiClient.post("/api/mobile/notifications/read-all");
}

export async function deleteNotification(id: string) {
  await apiClient.delete(`/api/mobile/notifications/${id}`);
}
