import { uid } from "@/lib/utils";
import type { User } from "@/types";

/** Mock authentication, NOT secure. Passwords are neither checked nor stored. Swap for BetterAuth. */
export function findAccount(users: User[], email: string) {
  return users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
}

/** Registration always yields a customer; no role is accepted from the form. */
export function newCustomer(input: { name: string; email: string; role?: string; avatar?: string }): User {
  return { ...input, id: uid("u"), role: "customer", active: true, joined: new Date().toISOString().slice(0, 10) };
}