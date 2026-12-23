"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type NotificationListResult,
} from "@/lib/api";
import { playNotificationTone } from "@/lib/notification-sound";
import { useStore } from "./use-store";

const POLL_INTERVAL_MS = 30_000;
const SOUND_STORAGE_KEY = "caterpro-notification-sound";

/** Header notifications: the latest `limit` items for the signed-in user. */
export function useNotifications(limit = 5) {
  const { user, ready } = useStore();
  const pathname = usePathname();
  const userId = user?.id;
  const [data, setData] = useState<NotificationListResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const soundEnabledRef = useRef(true);
  const previousUnread = useRef<number | null>(null);
  const inFlight = useRef(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(SOUND_STORAGE_KEY);
      if (stored === "false") {
        soundEnabledRef.current = false;
        setSoundEnabled(false);
      }
    } catch {
      /* storage unavailable: keep the default */
    }
  }, []);

  const load = useCallback(async (silent = false) => {
    if (!ready || !userId || inFlight.current) {
      if (!userId) setData(null);
      return;
    }
    inFlight.current = true;
    if (!silent) setLoading(true);
    setError("");
    try {
      const result = await getNotifications({ limit });
      setData(result);
      const previous = previousUnread.current;
      if (previous !== null && result.unreadCount > previous && soundEnabledRef.current) {
        playNotificationTone();
      }
      previousUnread.current = result.unreadCount;
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Notifications could not be loaded.");
    } finally {
      inFlight.current = false;
      setLoading(false);
    }
  }, [limit, ready, userId]);

  // Initial load and refresh after navigation.
  useEffect(() => {
    void load();
  }, [load, pathname]);

  // Keep the bell current without a reload while the dashboard is open.
  useEffect(() => {
    if (!userId) return;

    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void load(true);
    }, POLL_INTERVAL_MS);
    const refresh = () => {
      if (document.visibilityState === "visible") void load(true);
    };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [load, userId]);

  const markAllRead = useCallback(async () => {
    if (!data?.unreadCount) return;
    try {
      await markAllNotificationsRead();
      setData((current) => current ? {
        ...current,
        items: current.items.map((item) => ({ ...item, isRead: true })),
        unreadCount: 0,
      } : current);
      previousUnread.current = 0;
    } catch {
      /* keep the unread state if the request fails */
    }
  }, [data?.unreadCount]);

  const markRead = useCallback(async (id: string) => {
    const target = data?.items.find((item) => item._id === id);
    if (!target || target.isRead) return;
    try {
      await markNotificationRead(id);
      setData((current) => {
        if (!current) return current;
        const unreadCount = Math.max(0, current.unreadCount - 1);
        previousUnread.current = unreadCount;
        return {
          ...current,
          items: current.items.map((item) => item._id === id ? { ...item, isRead: true } : item),
          unreadCount,
        };
      });
    } catch {
      /* the next refresh reconciles it */
    }
  }, [data?.items]);

  const toggleSound = useCallback(() => {
    const next = !soundEnabledRef.current;
    soundEnabledRef.current = next;
    setSoundEnabled(next);
    try {
      localStorage.setItem(SOUND_STORAGE_KEY, String(next));
    } catch {
      /* storage unavailable: the preference lasts for this page */
    }
    // This click is a user gesture, so the browser allows the sample tone.
    if (next) playNotificationTone();
  }, []);

  return {
    items: data?.items ?? [],
    unread: data?.unreadCount ?? 0,
    total: data?.total ?? 0,
    loading,
    error,
    refresh: load,
    markAllRead,
    markRead,
    soundEnabled,
    toggleSound,
  };
}
