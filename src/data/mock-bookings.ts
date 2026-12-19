import type { Booking, BookingStatus, PaymentStatus } from "@/types";
import { PACKAGES } from "./mock-packages";
import { USERS } from "./mock-users";

type Row = [string, string, string, number, string, string, string, BookingStatus, PaymentStatus, string, string?];
const rows: Row[] = [
  ["BK-1001", "u-cus1", "royal-wedding", 200, "Wedding", "2027-01-22", "Bashundhara Convention Hall", "confirmed", "unpaid", "2026-11-20"],
  ["BK-1002", "u-cus1", "family-table", 30, "Family Gathering", "2026-12-28", "Uttara Sector 7", "pending", "unpaid", "2026-12-12"],
  ["BK-1003", "u-cus1", "garden-grill", 60, "Outdoor Event", "2026-11-14", "Gulshan rooftop", "completed", "unpaid", "2026-10-25"],
  ["BK-1004", "u-cus1", "little-stars", 35, "Birthday", "2026-09-19", "Dhanmondi 8/A", "completed", "paid", "2026-09-01"],
  ["BK-1005", "u-cus2", "eid-gathering", 45, "Family Gathering", "2027-01-05", "Mirpur DOHS", "pending", "unpaid", "2026-12-10"],
  ["BK-1006", "u-cus3", "emerald-reception", 180, "Wedding", "2026-12-19", "Army Golf Club", "preparation", "unpaid", "2026-11-02"],
  ["BK-1007", "u-cus4", "executive-lunch", 50, "Corporate", "2026-12-16", "Kawran Bazar office", "in_progress", "unpaid", "2026-12-01"],
  ["BK-1008", "u-cus2", "royal-wedding", 250, "Wedding", "2026-10-09", "Officers Club", "completed", "paid", "2026-08-30"],
  ["BK-1009", "u-cus3", "conference-day", 90, "Corporate", "2026-11-06", "Agargaon ICT Tower", "completed", "paid", "2026-10-11"],
  ["BK-1010", "u-cus4", "family-table", 20, "Family Gathering", "2026-12-20", "Bashundhara R/A", "rejected", "unpaid", "2026-12-03"],
  ["BK-1011", "u-cus1", "sweet-milestone", 40, "Birthday", "2026-12-06", "Banani", "cancelled", "unpaid", "2026-11-18"],
  ["BK-1012", "u-cus2", "garden-grill", 75, "Outdoor Event", "2026-08-21", "Purbachal resort", "completed", "refunded", "2026-08-01", "Customer reported that the grill station started 90 minutes late."],
];

export const BOOKINGS: Booking[] = rows.map(
  ([id, customerId, packageId, guests, eventType, eventDate, location, status, paymentStatus, createdAt, issue]) => {
    const p = PACKAGES.find((x) => x.id === packageId)!;
    return {
      id, customerId, packageId, guests, eventType, eventDate, location, status, paymentStatus, createdAt, issue,
      customerName: USERS.find((x) => x.id === customerId)!.name,
      managerId: p.managerId, packageName: p.name, pricePerPerson: p.price, total: p.price * guests,
      phone: "01712-345678", instructions: "Please arrive two hours early for setup.",
    };
  },
);
