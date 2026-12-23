"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Bell, BellOff, BellRing, CalendarDays, CalendarCheck, CreditCard, Heart, LayoutDashboard, Menu, Package, PanelsTopLeft, ReceiptText, Store, Tags, UserRound, Users, UserCog, UtensilsCrossed } from "lucide-react";
import { ProfileMenu } from "@/components/navbar/navbar";
import { Logo, ThemeToggle } from "@/components/shared/common";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/card";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useStore } from "@/hooks/use-store";
import { useNotifications } from "@/hooks/use-notifications";
import type { NotificationRecord, NotificationType } from "@/lib/api";
import { day, titleCase } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { Role } from "@/types";

const NOTIFICATION_DOT: Record<NotificationType, string> = {
  BOOKING_CREATED: "bg-sky-500",
  BOOKING_CONFIRMED: "bg-primary",
  BOOKING_REJECTED: "bg-danger",
  BOOKING_CANCELLED: "bg-gold",
  BOOKING_PREPARATION: "bg-sky-500",
  BOOKING_IN_PROGRESS: "bg-sky-500",
  BOOKING_COMPLETED: "bg-primary",
  PAYMENT_RECEIVED: "bg-primary",
  PAYMENT_FAILED: "bg-danger",
  BOOKING_ISSUE: "bg-danger",
  BOOKING_FRAUD: "bg-danger",
};

type Item = [string, string, React.ElementType];
const NAV: Record<Role, Item[]> = {
  customer: [["", "Overview", LayoutDashboard], ["/notifications", "Notifications", Bell], ["/packages", "Explore Packages", Package], ["/bookings", "My Bookings", CalendarCheck], ["/payments", "Payment History", CreditCard], ["/wishlist", "Saved Packages", Heart], ["/profile", "Profile", UserRound]],
  manager: [["", "Overview", LayoutDashboard], ["/notifications", "Notifications", Bell], ["/packages", "Packages", Package], ["/menu-items", "Menu Items", UtensilsCrossed], ["/bookings", "Booking Requests", CalendarCheck], ["/events", "Events", PanelsTopLeft], ["/calendar", "Calendar", CalendarDays], ["/payments", "Payments & Revenue", CreditCard], ["/profile", "Business Profile", Store]],
  admin: [["", "Overview", LayoutDashboard], ["/notifications", "Notifications", Bell], ["/managers", "Managers", UserCog], ["/customers", "Customers", Users], ["/packages", "Packages", Package], ["/categories", "Categories", Tags], ["/bookings", "Bookings", CalendarCheck], ["/calendar", "Calendar", CalendarDays], ["/transactions", "Transactions", ReceiptText], ["/profile", "Profile", UserRound]],
};

const notificationHref = (notification: NotificationRecord, fallback: string) => {
  if (!notification.relatedEntityId) return fallback;
  if (notification.relatedEntityType === "BOOKING") return `/booking/${notification.relatedEntityId}`;
  if (notification.relatedEntityType === "PACKAGE") return `/packages/${notification.relatedEntityId}`;
  return fallback;
};

/** Client-side demo guard only. Real protection belongs in middleware and on the API. */
export function DashboardShell({ role, children }: { role: Role; children: React.ReactNode }) {
  const { user, ready } = useStore();
  const path = usePathname();
  const router = useRouter();
  const base = `/dashboard/${role}`;
  const { items: notifications, unread, loading: notificationsLoading, error: notificationsError, refresh, markAllRead, markRead, soundEnabled, toggleSound } =
    useNotifications(5);

  useEffect(() => {
    if (!ready) return;
    if (!user) router.replace("/login");
    else if (user.role !== role) router.replace("/unauthorized");
  }, [ready, user, role, router]);

  if (!ready || !user || user.role !== role)
    return <div className="space-y-4 p-6" aria-busy="true"><Skeleton className="h-10 w-48" /><Skeleton className="h-32" /><Skeleton className="h-64" /><span className="sr-only">Loading dashboard</span></div>;

  const isActive = (sub: string) => (sub ? path.startsWith(base + sub) : path === base);
  const nav = (inDrawer: boolean) => (
    <nav aria-label="Dashboard" className="flex flex-col gap-1">
      {NAV[role].map(([sub, label, Icon]) => {
        const href = base + sub;
        const link = (
          <Link key={sub} href={href} prefetch={false} aria-current={isActive(sub) ? "page" : undefined}
            className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors", isActive(sub) ? "bg-primary font-medium text-white" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
            <Icon className="size-4.5" />{label}
          </Link>
        );
        return inDrawer ? <DialogClose key={sub} asChild>{link}</DialogClose> : link;
      })}
    </nav>
  );
  const crumbs = path.split("/").filter(Boolean).slice(1);

  return (
    <div className="min-h-dvh bg-background lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col gap-6 overflow-y-auto border-r bg-card p-4 lg:flex">
        <Logo />
        {nav(false)}
        <p className="mt-auto rounded-xl bg-muted p-3 text-xs text-muted-foreground">Demo {titleCase(role)} account. Data is saved only in this browser.</p>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b bg-card/90 px-4 backdrop-blur sm:px-6">
          <Dialog>
            <DialogTrigger asChild><Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open sidebar"><Menu /></Button></DialogTrigger>
            <DialogContent side="left" title="CaterPro">{nav(true)}</DialogContent>
          </Dialog>
          <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
            <ol className="flex gap-1.5 overflow-hidden text-sm whitespace-nowrap text-muted-foreground">
              {crumbs.map((c, i) => {
                const href = "/dashboard/" + crumbs.slice(0, i + 1).join("/");
                const label = /^(BK-|PKG-)/i.test(c) ? c.toUpperCase() : titleCase(c.replace(/-/g, "_"));
                const last = i === crumbs.length - 1;
                // Only link segments that have a real page.
                const linkable = !last && (i === 0 || NAV[role].some(([s]) => base + s === href));
                return (
                  <li key={href} className={cn("flex gap-1.5", last ? "truncate font-medium text-foreground" : "max-sm:hidden")}>
                    {linkable ? <Link href={href} className="hover:text-foreground">{label}</Link> : <span>{label}</span>}
                    {!last && <span aria-hidden>/</span>}
                  </li>
                );
              })}
            </ol>
          </nav>
          <Button asChild variant="ghost" size="sm" className="max-sm:hidden"><Link href="/">View site</Link></Button>
          <ThemeToggle />
          <DropdownMenu onOpenChange={(open: boolean) => { if (open) void refresh(true); }}>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="relative" aria-label={`Notifications, ${unread} unread`}>
                <Bell />{unread > 0 && <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-gold" />}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-80">
              <DropdownMenuLabel className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                  Notifications
                  <button
                    type="button"
                    onClick={toggleSound}
                    aria-pressed={soundEnabled}
                    aria-label={soundEnabled ? "Mute notification sound" : "Enable notification sound"}
                    title={soundEnabled ? "Notification sound on" : "Notification sound off"}
                    className="text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {soundEnabled ? <BellRing className="size-3.5" /> : <BellOff className="size-3.5" />}
                  </button>
                </span>
                {unread > 0 ? (
                  <button type="button" className="text-[10px] font-normal underline" onClick={() => void markAllRead()}>Mark all read</button>
                ) : <span className="text-[10px] font-normal">All read</span>}
              </DropdownMenuLabel>
              <div className="max-h-80 overflow-y-auto">
                {notificationsLoading && !notifications.length ? (
                  <p className="px-2.5 py-3 text-xs text-muted-foreground">Loading notifications…</p>
                ) : notificationsError && !notifications.length ? (
                  <p role="alert" className="px-2.5 py-3 text-xs text-danger">{notificationsError}</p>
                ) : !notifications.length ? (
                  <p className="px-2.5 py-3 text-xs text-muted-foreground">No notifications yet.</p>
                ) : notifications.map((notification) => (
                  <DropdownMenuItem key={notification._id} asChild className="flex-col items-start gap-0.5">
                    <Link href={notificationHref(notification, `${base}/notifications`)} onClick={() => void markRead(notification._id)}>
                      <span className="flex w-full items-center gap-2">
                        <span aria-hidden className={cn("size-2 shrink-0 rounded-full", NOTIFICATION_DOT[notification.type])} />
                        <span className={cn("min-w-0 truncate", notification.isRead ? "text-muted-foreground" : "font-medium")}>{notification.title}</span>
                        <span className="ml-auto shrink-0 text-[10px] font-normal text-muted-foreground">{notification.createdAt ? day(notification.createdAt) : ""}</span>
                      </span>
                      <span className="line-clamp-2 pl-4 text-xs text-muted-foreground">{notification.message}</span>
                    </Link>
                  </DropdownMenuItem>
                ))}
              </div>
              <div className="mt-1 border-t pt-1">
                <DropdownMenuItem asChild>
                  <Link href={`${base}/notifications`} className="justify-center text-xs">View all notifications</Link>
                </DropdownMenuItem>
              </div>
            </DropdownMenuContent>
          </DropdownMenu>
          <ProfileMenu />
        </header>
        <main id="main" className="mx-auto max-w-7xl p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
