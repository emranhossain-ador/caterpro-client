import { format, parseISO, subMonths } from "date-fns";
import { BOOKING_STATUSES } from "@/lib/constants";
import { titleCase } from "@/lib/formatters";
import type { Booking, Transaction, User } from "@/types";

/** Last six months, including the current one. */
function months() {
  return Array.from({ length: 6 }, (_, i) => subMonths(new Date(), 5 - i)).map((d) => ({ key: format(d, "yyyy-MM"), label: format(d, "MMM") }));
}
const sum = (list: Transaction[]) => list.reduce((n, t) => n + t.amount, 0);

export const revenue = (tx: Transaction[]) => sum(tx.filter((t) => t.status === "successful"));
export const monthlyRevenue = (tx: Transaction[]) =>
  months().map((m) => ({ label: m.label, value: revenue(tx.filter((t) => t.date.startsWith(m.key))) }));
export const monthlyBookings = (list: Booking[]) =>
  months().map((m) => ({ label: m.label, value: list.filter((b) => b.createdAt.startsWith(m.key)).length }));
export const userGrowth = (users: User[]) =>
  months().map((m) => ({ label: m.label, value: users.filter((u) => format(parseISO(u.joined), "yyyy-MM") <= m.key).length }));
export const statusCounts = (list: Booking[]) =>
  BOOKING_STATUSES.map((s) => ({ label: titleCase(s), value: list.filter((b) => b.status === s).length })).filter((x) => x.value);
export const upcoming = (list: Booking[]) => {
  const today = format(new Date(), "yyyy-MM-dd");
  return list.filter((b) => b.eventDate >= today && ["confirmed", "preparation", "in_progress"].includes(b.status))
    .sort((a, b) => a.eventDate.localeCompare(b.eventDate));
};
