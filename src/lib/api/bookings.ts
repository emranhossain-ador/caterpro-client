import { apiRequest } from "./client";

export type BookingStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PREPARATION"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "REJECTED"
  | "CANCELLED";

export type CreateBookingInput = {
  packageId: string;
  eventType: string;
  eventDate: string;
  eventTime: string;
  guestCount: number;
  eventLocation: string;
  contactInformation: {
    name: string;
    phone: string;
    email?: string;
  };
  specialInstructions?: string;
};

export type BookingRecord = {
  _id: string;
  bookingNumber: string;
  customerId: string;
  managerId: string;
  packageId: string;
  packageSnapshot: {
    name: string;
    description?: string;
    images: string[];
    categoryName?: string;
    pricePerPerson: number;
    minimumGuests?: number;
    maximumGuests?: number;
    estimatedPreparationTime?: number;
    menuItems: { name: string; description?: string; image?: string; category: string }[];
  };
  eventType: string;
  eventDate: string;
  eventTime: string;
  guestCount: number;
  eventLocation: string;
  contactInformation: { name: string; phone: string; email?: string };
  specialInstructions?: string;
  pricePerPerson: number;
  totalAmount: number;
  bookingStatus: BookingStatus;
  paymentStatus: "PENDING" | "PAID" | "FAILED" | "REFUNDED";
  statusHistory: { status: BookingStatus; changedAt: string; note?: string }[];
  hiddenFromCustomerAt?: string;
  createdAt?: string;
  updatedAt?: string;
};

export function createBooking(input: CreateBookingInput) {
  return apiRequest<BookingRecord>("/bookings", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function getBookingsForCurrentUser() {
  return apiRequest<BookingRecord[]>("/bookings");
}

export function getBookingById(id: string) {
  return apiRequest<BookingRecord>(`/bookings/${encodeURIComponent(id)}`);
}

export function updateBookingStatus(id: string, status: BookingStatus, note?: string) {
  return apiRequest<BookingRecord>(`/bookings/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status, ...(note ? { note } : {}) }),
  });
}

export function cancelBooking(id: string, note?: string) {
  return apiRequest<BookingRecord>(`/bookings/${encodeURIComponent(id)}/cancel`, {
    method: "POST",
    body: JSON.stringify({ ...(note ? { note } : {}) }),
  });
}

export function deleteBookingFromCustomerHistory(id: string) {
  return apiRequest<BookingRecord>(`/bookings/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
