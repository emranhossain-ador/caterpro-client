import { apiRequest } from "./client";

export type PaymentAttemptStatus = "PENDING" | "PAID" | "FAILED";

export type CheckoutSessionResult = {
  paymentId: string;
  checkoutSessionId: string;
  url: string;
};

export type PaymentRecord = {
  _id: string;
  bookingId: string;
  bookingNumber: string;
  amount: number;
  currency: string;
  status: PaymentAttemptStatus;
  stripePaymentIntentId?: string;
  paidAt?: string;
  createdAt?: string;
};

export type PaymentHistoryRecord = {
  paymentId: string;
  bookingId: string;
  bookingNumber: string;
  customerId: string;
  customerName: string;
  managerId: string;
  managerName: string;
  packageName: string;
  eventDate: string;
  amount: number;
  currency: string;
  status: PaymentAttemptStatus;
  provider: "stripe";
  transactionId?: string;
  paidAt?: string;
  createdAt?: string;
};

export function getPaymentsForCurrentUser() {
  return apiRequest<PaymentHistoryRecord[]>("/payments");
}

export function createCheckoutSession(bookingId: string) {
  return apiRequest<CheckoutSessionResult>("/payments/create-checkout-session", {
    method: "POST",
    body: JSON.stringify({ bookingId }),
  });
}

export function getPayment(paymentId: string) {
  return apiRequest<PaymentRecord>(`/payments/${encodeURIComponent(paymentId)}`);
}
