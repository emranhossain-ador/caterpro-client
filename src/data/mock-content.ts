import { AVATARS, IMG } from "@/lib/images";
import type { Notification, Testimonial } from "@/types";

/** Sample content for the demo, not real customer reviews. */
export const TESTIMONIALS: Testimonial[] = [
  { name: "Sample: Nabila R.", avatar: AVATARS.c, rating: 5, event: "Wedding", review: "The kacchi was the talk of the reception, and the team handled 300 guests calmly." },
  { name: "Sample: Fahim S.", avatar: AVATARS.d, rating: 5, event: "Corporate", review: "Lunch arrived on time for every session. Booking took a few minutes." },
  { name: "Sample: Rumana H.", avatar: AVATARS.a, rating: 4, event: "Birthday", review: "Clear per-person pricing made planning my daughter's party easy." },
];

export const NOTIFICATIONS: Notification[] = [
  { id: "n1", role: "customer", text: "BK-1003 is completed. Payment is now available.", date: "2026-11-14", read: false },
  { id: "n2", role: "customer", text: "BK-1001 was confirmed by Saffron Table Catering.", date: "2026-11-22", read: true },
  { id: "n3", role: "manager", text: "New booking request BK-1002 from Nusrat Jahan.", date: "2026-12-12", read: false },
  { id: "n4", role: "manager", text: "BK-1005 is waiting for your response.", date: "2026-12-10", read: false },
  { id: "n5", role: "admin", text: "An issue was reported on BK-1012.", date: "2026-08-22", read: false },
];

export const GALLERY = [
  { src: IMG.weddingTable, label: "Wedding reception table", wide: true },
  { src: IMG.conference, label: "Corporate conference" },
  { src: IMG.birthday, label: "Birthday party" },
  { src: IMG.plated, label: "Plated dinner service" },
  { src: IMG.spread, label: "Premium food arrangement", wide: true },
];
