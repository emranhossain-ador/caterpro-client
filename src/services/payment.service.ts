import { delay } from "@/lib/mock-api";
import { uid } from "@/lib/utils";
import type { Booking, PaymentMethod, Transaction } from "@/types";
import { canPay } from "./booking.service";

export type DemoOutcome = "successful" | "failed";

/**
 * DEMO ONLY. No money moves and no gateway is contacted; the caller picks the outcome.
 * Real flow: POST /api/payments/init, redirect to SSLCommerz or Stripe, then the backend
 * verifies the webhook / IPN and is the only thing allowed to mark a booking paid.
 */
export async function simulatePayment(booking: Booking, method: PaymentMethod, outcome: DemoOutcome): Promise<Transaction> {
  if (!canPay(booking)) throw new Error("Payment is not available for this booking.");
  await delay(1600);
  return {
    id: uid("TXN"), bookingId: booking.id, customerName: booking.customerName, managerId: booking.managerId,
    amount: booking.total, method, date: new Date().toISOString().slice(0, 10), status: outcome,
  };
}
