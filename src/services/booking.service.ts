/**
 * Business rules for the demo. These only guard the UI: the Express API must
 * enforce every one of them again, including price and total calculation.
 */
import { EVENT_FLOW } from "@/lib/constants";
import { uid } from "@/lib/utils";
import type { Booking, BookingStatus, CateringPackage, User } from "@/types";

export interface BookingInput {
  eventType: string; eventDate: string; location: string; guests: number; phone: string; instructions: string;
}

export const bookingTotal = (price: number, guests: number) => price * guests;
export const canCancel = (b: Booking) => b.status === "pending";
export const canRespond = (b: Booking) => b.status === "pending";
export const canPay = (b: Booking) => b.status === "completed" && b.paymentStatus === "unpaid";

export function nextStatus(status: BookingStatus): BookingStatus | null {
  const i = EVENT_FLOW.indexOf(status);
  return i >= 0 && i < EVENT_FLOW.length - 1 ? EVENT_FLOW[i + 1] : null;
}

export function buildBooking(pkg: CateringPackage, customer: User, input: BookingInput): Booking {
  if (input.guests < pkg.minGuests) throw new Error(`Minimum ${pkg.minGuests} guests required.`);
  return {
    ...input,
    id: uid("BK"),
    customerId: customer.id, customerName: customer.name, managerId: pkg.managerId,
    packageId: pkg.id, packageName: pkg.name, pricePerPerson: pkg.price,
    total: bookingTotal(pkg.price, input.guests),
    status: "pending", paymentStatus: "unpaid",
    createdAt: new Date().toISOString().slice(0, 10),
  };
}
