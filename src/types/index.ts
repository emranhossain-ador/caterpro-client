export type Role = "customer" | "manager" | "admin";
export type FoodCategory = "Appetizer" | "Main Course" | "Dessert" | "Beverage";
export type BookingStatus =
  | "pending" | "confirmed" | "preparation" | "in_progress" | "completed" | "rejected" | "cancelled";
export type PaymentStatus = "unpaid" | "paid" | "refunded";
export type TransactionStatus = "successful" | "pending" | "failed" | "refunded";
export type PaymentMethod = "SSLCommerz" | "Stripe";

export interface User {
  id: string; name: string; email: string; phone?: string; role: Role;
  active: boolean; avatar?: string; joined: string; address?: string;
}
export interface Business {
  managerId: string; name: string; email: string; description: string; phone?: string; address: string; image: string;
}
export interface Category { id: string; name: string; description: string; image: string }
export interface MenuItem {
  id: string; name: string; description: string; image: string; category: FoodCategory;
}
export interface CateringPackage {
  id: string; name: string; description: string; categoryId: string; image: string; gallery: string[];
  price: number; minGuests: number; info: string; managerId: string; menu: MenuItem[];
  /** set by the manager */ available: boolean;
  /** set by the admin */ visible: boolean;
}
export interface Booking {
  id: string; customerId: string; customerName: string; managerId: string;
  packageId: string; packageName: string; pricePerPerson: number; guests: number; total: number;
  eventType: string; eventDate: string; location: string; phone: string; instructions: string;
  status: BookingStatus; paymentStatus: PaymentStatus; createdAt: string; issue?: string;
}
export interface Transaction {
  id: string; bookingId: string; customerName: string; managerId: string;
  amount: number; method: PaymentMethod; date: string; status: TransactionStatus;
}
export interface Notification { id: string; role: Role; text: string; date: string; read: boolean }
export interface Testimonial { name: string; avatar: string; rating: number; review: string; event: string }
