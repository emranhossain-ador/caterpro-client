import type { Transaction, TransactionStatus } from "@/types";
import { BOOKINGS } from "./mock-bookings";

const rows: [string, string, TransactionStatus, "SSLCommerz" | "Stripe", string][] = [
  ["TXN-90012", "BK-1012", "refunded", "SSLCommerz", "2026-08-23"],
  ["TXN-90021", "BK-1004", "successful", "SSLCommerz", "2026-09-20"],
  ["TXN-90034", "BK-1008", "successful", "Stripe", "2026-10-10"],
  ["TXN-90040", "BK-1009", "failed", "Stripe", "2026-11-07"],
  ["TXN-90041", "BK-1009", "successful", "SSLCommerz", "2026-11-07"],
  ["TXN-90052", "BK-1003", "pending", "SSLCommerz", "2026-11-15"],
];

export const TRANSACTIONS: Transaction[] = rows.map(([id, bookingId, status, method, date]) => {
  const b = BOOKINGS.find((x) => x.id === bookingId)!;
  return { id, bookingId, status, method, date, amount: b.total, customerName: b.customerName, managerId: b.managerId };
});
