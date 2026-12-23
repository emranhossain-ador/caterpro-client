import { apiRequest } from "./client";

export type NotificationType =
  | "BOOKING_CREATED"
  | "BOOKING_CONFIRMED"
  | "BOOKING_REJECTED"
  | "BOOKING_CANCELLED"
  | "BOOKING_PREPARATION"
  | "BOOKING_IN_PROGRESS"
  | "BOOKING_COMPLETED"
  | "PAYMENT_RECEIVED"
  | "PAYMENT_FAILED"
  | "BOOKING_ISSUE"
  | "BOOKING_FRAUD";

export type NotificationEntityType = "BOOKING" | "PAYMENT" | "PACKAGE";

export type NotificationRecord = {
  _id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  relatedEntityType?: NotificationEntityType;
  relatedEntityId?: string;
  isRead: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type NotificationListResult = {
  items: NotificationRecord[];
  total: number;
  unreadCount: number;
  page: number;
  limit: number;
  pages: number;
};

export type NotificationListOptions = {
  page?: number;
  limit?: number;
  unreadOnly?: boolean;
};

/** Always returns the signed-in user's own notifications; no userId is sent. */
export function getNotifications(options: NotificationListOptions = {}) {
  const query = new URLSearchParams();
  if (options.page) query.set("page", String(options.page));
  if (options.limit) query.set("limit", String(options.limit));
  if (options.unreadOnly) query.set("unreadOnly", "true");
  const suffix = query.toString();
  return apiRequest<NotificationListResult>(`/notifications${suffix ? `?${suffix}` : ""}`);
}

export function markNotificationRead(id: string) {
  return apiRequest<NotificationRecord>(`/notifications/${encodeURIComponent(id)}/read`, {
    method: "PATCH",
  });
}

export function markAllNotificationsRead() {
  return apiRequest<{ modified: number }>("/notifications/read-all", {
    method: "PATCH",
  });
}
