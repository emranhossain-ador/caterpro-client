"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell, BellOff, CheckCheck, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { EmptyState, PageHeader, Pagination } from "@/components/shared/common";
import { Button } from "@/components/ui/button";
import { Card, Skeleton } from "@/components/ui/card";
import { Tabs } from "@/components/ui/controls";
import {
  ApiRequestError,
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type NotificationListResult,
  type NotificationRecord,
  type NotificationType,
} from "@/lib/api";
import { day, titleCase } from "@/lib/formatters";
import { cn } from "@/lib/utils";

const TYPE_STYLE: Record<NotificationType, string> = {
  BOOKING_CREATED: "border-sky-500/30 bg-sky-500/10 text-sky-700",
  BOOKING_CONFIRMED: "border-primary/30 bg-primary/10 text-primary",
  BOOKING_REJECTED: "border-danger/30 bg-danger/10 text-danger",
  BOOKING_CANCELLED: "border-gold/40 bg-gold/10 text-gold-ink",
  BOOKING_PREPARATION: "border-sky-500/30 bg-sky-500/10 text-sky-700",
  BOOKING_IN_PROGRESS: "border-sky-500/30 bg-sky-500/10 text-sky-700",
  BOOKING_COMPLETED: "border-primary/30 bg-primary/10 text-primary",
  PAYMENT_RECEIVED: "border-primary/30 bg-primary/10 text-primary",
  PAYMENT_FAILED: "border-danger/30 bg-danger/10 text-danger",
  BOOKING_ISSUE: "border-danger/30 bg-danger/10 text-danger",
  BOOKING_FRAUD: "border-danger/30 bg-danger/10 text-danger",
};

const typeLabel = (type: NotificationType) => titleCase(type.replaceAll("_", " ").toLowerCase());

const notificationHref = (notification: NotificationRecord) =>
  notification.relatedEntityType === "BOOKING" && notification.relatedEntityId
    ? `/booking/${notification.relatedEntityId}`
    : notification.relatedEntityType === "PACKAGE" && notification.relatedEntityId
      ? `/packages/${notification.relatedEntityId}`
      : undefined;

export function NotificationsView() {
  const [tab, setTab] = useState<"all" | "unread">("all");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<NotificationListResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      setData(await getNotifications({ page, limit: 10, unreadOnly: tab === "unread" }));
    } catch (requestError) {
      setError(requestError instanceof ApiRequestError ? requestError.message : "Notifications could not be loaded.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, tab]);

  useEffect(() => {
    void load();
  }, [load]);

  async function markAllRead() {
    setBusy(true);
    try {
      await markAllNotificationsRead();
      setData((current) => current ? {
        ...current,
        items: current.items.map((item) => ({ ...item, isRead: true })),
        unreadCount: 0,
      } : current);
      toast.success("All notifications marked as read");
    } catch (requestError) {
      toast.error("Could not mark notifications as read", {
        description: requestError instanceof ApiRequestError ? requestError.message : "Please try again.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function markRead(notification: NotificationRecord) {
    if (notification.isRead) return;
    try {
      await markNotificationRead(notification._id);
      setData((current) => current ? {
        ...current,
        items: current.items.map((item) => item._id === notification._id ? { ...item, isRead: true } : item),
        unreadCount: Math.max(0, current.unreadCount - 1),
      } : current);
    } catch (requestError) {
      toast.error("Could not mark the notification as read", {
        description: requestError instanceof ApiRequestError ? requestError.message : "Please try again.",
      });
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Notifications"
        description={`Booking and payment updates for your account${data ? ` · ${data.unreadCount} unread` : ""}.`}
        action={
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" disabled={busy || !data?.unreadCount} onClick={() => void markAllRead()}>
              <CheckCheck /> Mark all read
            </Button>
            <Button type="button" variant="outline" disabled={loading || refreshing} onClick={() => void load(true)}>
              <RefreshCw className={refreshing ? "animate-spin" : ""} /> Refresh
            </Button>
          </div>
        }
      />

      <Card className="min-w-0">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Tabs
            value={tab}
            onChange={(value) => { setTab(value as "all" | "unread"); setPage(1); }}
            tabs={[
              { value: "all", label: "All" },
              { value: "unread", label: `Unread${data ? ` (${data.unreadCount})` : ""}` },
            ]}
          />
          <p className="text-xs text-muted-foreground">Showing page {data?.page ?? page} of {data?.pages ?? 1}</p>
        </div>

        {error && <p role="alert" className="mb-4 rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">{error}</p>}

        {loading ? (
          <div className="space-y-3" aria-busy="true"><Skeleton className="h-20" /><Skeleton className="h-20" /><Skeleton className="h-20" /></div>
        ) : error ? (
          <EmptyState title="Notifications could not be loaded" text="Retry to fetch your notifications." action={<Button type="button" variant="outline" onClick={() => void load()}>Try again</Button>} />
        ) : !data?.items.length ? (
          <EmptyState
            title={tab === "unread" ? "No unread notifications" : "No notifications yet"}
            text="Booking requests, status changes and payment updates will appear here."
            action={<BellOff className="mx-auto size-6 text-muted-foreground" />}
          />
        ) : (
          <ul className="divide-y">
            {data.items.map((notification) => {
              const href = notificationHref(notification);
              return (
                <li key={notification._id} className={cn("flex flex-wrap items-start gap-3 py-4 first:pt-0 last:pb-0", !notification.isRead && "bg-primary/[0.03]")}>
                  <span aria-hidden className={cn("mt-1.5 grid size-8 shrink-0 place-items-center rounded-full border", notification.isRead ? "bg-muted text-muted-foreground" : "border-primary/30 bg-primary/10 text-primary")}>
                    <Bell className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className={cn("min-w-0", notification.isRead ? "text-muted-foreground" : "font-semibold")}>{notification.title}</p>
                      <span className={cn("rounded-full border px-2 py-0.5 text-[10px] font-medium whitespace-nowrap", TYPE_STYLE[notification.type])}>{typeLabel(notification.type)}</span>
                      {!notification.isRead && <span className="rounded-full bg-gold px-2 py-0.5 text-[10px] font-medium text-[#1b1406]">New</span>}
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{notification.message}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{notification.createdAt ? day(notification.createdAt) : ""}</p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-1.5">
                    {href && <Button asChild size="sm" variant="outline"><Link href={href} onClick={() => void markRead(notification)}>View booking</Link></Button>}
                    {!notification.isRead && <Button type="button" size="sm" variant="ghost" onClick={() => void markRead(notification)}>Mark read</Button>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {data && <Pagination page={data.page} pages={data.pages} onPage={setPage} />}
      </Card>
    </div>
  );
}
