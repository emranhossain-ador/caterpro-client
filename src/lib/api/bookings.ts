import { apiRequest } from "./client";

export type BookingStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PREPARATION"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "REJECTED"
  | "CANCELLED";

export type BookingPaymentStatus = "UNPAID" | "PAID";
export type BookingIssueStatus = "OPEN" | "RESOLVED" | "DISMISSED";

export type AdminBookingFilters = {
  customerSearch?: string;
  managerId?: string;
  eventDate?: string;
  paymentStatus?: BookingPaymentStatus | "";
  bookingStatus?: BookingStatus | "";
  issueStatus?: BookingIssueStatus | "";
  fraudulent?: boolean;
};

export type CreateBookingInput = {
  packageId: string;
  eventType: string;
  eventDate: string;
  eventTime: string;
  eventEndTime: string;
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
  eventEndTime?: string;
  guestCount: number;
  eventLocation: string;
  contactInformation: { name: string; phone: string; email?: string };
  specialInstructions?: string;
  pricePerPerson: number;
  totalAmount: number;
  bookingStatus: BookingStatus;
  paymentStatus: BookingPaymentStatus;
  paymentRecordId?: string;
  paymentTransactionId?: string;
  paidAt?: string;
  statusHistory: { status: BookingStatus; changedAt: string; note?: string }[];
  reportedIssue?: {
    description: string;
    reportedBy: string;
    reportedAt: string;
    status: BookingIssueStatus;
    handledBy?: string;
    handledAt?: string;
    handlingNote?: string;
  };
  isFlaggedFraudulent?: boolean;
  fraudReason?: string;
  fraudMarkedBy?: string;
  fraudMarkedAt?: string;
  adminNote?: string;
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

export function getAdminBookings(filters: AdminBookingFilters = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== "") query.set(key, String(value));
  }
  const suffix = query.toString();
  return apiRequest<BookingRecord[]>(`/bookings${suffix ? `?${suffix}` : ""}`);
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

export function reportBookingIssue(id: string, description: string) {
  return apiRequest<BookingRecord>(`/bookings/${encodeURIComponent(id)}/report-issue`, {
    method: "POST",
    body: JSON.stringify({ description }),
  });
}

export function handleBookingIssue(id: string, status: Exclude<BookingIssueStatus, "OPEN">, handlingNote?: string) {
  return apiRequest<BookingRecord>(`/bookings/${encodeURIComponent(id)}/issue`, {
    method: "PATCH",
    body: JSON.stringify({ status, ...(handlingNote ? { handlingNote } : {}) }),
  });
}

export function reviewBookingAsAdmin(
  id: string,
  input: { isFlaggedFraudulent: boolean; fraudReason?: string; adminNote?: string; cancelBooking?: boolean },
) {
  return apiRequest<BookingRecord>(`/bookings/${encodeURIComponent(id)}/admin-review`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function deleteBookingFromCustomerHistory(id: string) {
  return apiRequest<BookingRecord>(`/bookings/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
