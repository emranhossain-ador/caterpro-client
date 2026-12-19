import type { BookingStatus, FoodCategory, Role } from "@/types";

export const FOOD_CATEGORIES: FoodCategory[] = ["Appetizer", "Main Course", "Dessert", "Beverage"];
export const EVENT_TYPES = ["Wedding", "Corporate", "Birthday", "Outdoor Event", "Family Gathering", "Other"];
export const EVENT_FLOW: BookingStatus[] = ["confirmed", "preparation", "in_progress", "completed"];
export const BOOKING_STATUSES: BookingStatus[] = ["pending", ...EVENT_FLOW, "rejected", "cancelled"];
export const HOME_FOR: Record<Role, string> = {
  customer: "/dashboard/customer",
  manager: "/dashboard/manager",
  admin: "/dashboard/admin",
};
export const CONTACT = {
  email: "hello@caterpro.example",
  phone: "+880 1700-000000",
  address: "House 12, Road 27, Gulshan 1, Dhaka 1212",
};
