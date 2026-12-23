"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Bell, CalendarDays, CalendarCheck, CreditCard, Heart, LayoutDashboard, Menu, Package, PanelsTopLeft, ReceiptText, Store, Tags, UserRound, Users, UserCog, UtensilsCrossed } from "lucide-react";
import { ProfileMenu } from "@/components/navbar/navbar";
import { Logo, ThemeToggle } from "@/components/shared/common";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/card";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useStore } from "@/hooks/use-store";
import { day, titleCase } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { Role } from "@/types";

type Item = [string, string, React.ElementType];
const NAV: Record<Role, Item[]> = {
  customer: [["", "Overview", LayoutDashboard], ["/packages", "Explore Packages", Package], ["/bookings", "My Bookings", CalendarCheck], ["/payments", "Payment History", CreditCard], ["/wishlist", "Saved Packages", Heart], ["/profile", "Profile", UserRound]],
  manager: [["", "Overview", LayoutDashboard], ["/packages", "Packages", Package], ["/menu-items", "Menu Items", UtensilsCrossed], ["/bookings", "Booking Requests", CalendarCheck], ["/events", "Events", PanelsTopLeft], ["/calendar", "Calendar", CalendarDays], ["/payments", "Payments & Revenue", CreditCard], ["/profile", "Business Profile", Store]],
  admin: [["", "Overview", LayoutDashboard], ["/managers", "Managers", UserCog], ["/customers", "Customers", Users], ["/packages", "Packages", Package], ["/categories", "Categories", Tags], ["/bookings", "Bookings", CalendarCheck], ["/calendar", "Calendar", CalendarDays], ["/transactions", "Transactions", ReceiptText], ["/profile", "Profile", UserRound]],
};

/** Client-side demo guard only. Real protection belongs in middleware and on the API. */
export function DashboardShell({ role, children }: { role: Role; children: React.ReactNode }) {
  const { user, ready, notifications, readNotifications } = useStore();
  const path = usePathname();
  const router = useRouter();
  const base = `/dashboard/${role}`;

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
        const link = (
          <Link key={sub} href={base + sub} aria-current={isActive(sub) ? "page" : undefined}
            className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors", isActive(sub) ? "bg-[#145c45] font-medium text-white" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
            <Icon className="size-4.5" />{label}
          </Link>
        );
        return inDrawer ? <DialogClose key={sub} asChild>{link}</DialogClose> : link;
      })}
    </nav>
  );
  const mine = notifications.filter((n) => n.role === role);
  const unread = mine.filter((n) => !n.read).length;
  const crumbs = path.split("/").filter(Boolean).slice(1);

  return (
    <div className="min-h-dvh bg-cream lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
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
          <DropdownMenu onOpenChange={(open: boolean) => { if (!open) readNotifications(role); }}>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="relative" aria-label={`Notifications, ${unread} unread`}>
                <Bell />{unread > 0 && <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-gold" />}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-72">
              <DropdownMenuLabel>Notifications</DropdownMenuLabel>
              {mine.map((n) => (
                <DropdownMenuItem key={n.id} className="flex-col items-start gap-0.5">
                  <span className={n.read ? "text-muted-foreground" : "font-medium"}>{n.text}</span>
                  <span className="text-xs text-muted-foreground">{day(n.date)}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <ProfileMenu />
        </header>
        <main id="main" className="mx-auto max-w-7xl p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
