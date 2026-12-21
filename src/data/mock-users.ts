import { AVATARS, IMG } from "@/lib/images";
import type { Business, User } from "@/types";

const user = (id: string, name: string, email: string, role: User["role"], joined: string, av = "", active = true): User => ({
  id, name, email, role, joined, avatar: av, active, phone: "01712-345678", address: "Dhaka",
});

/** The first entry of each role is the demo login account. */
export const USERS: User[] = [
  user("u-cus1", "Nusrat Jahan", "customer@caterpro.demo", "customer", "2026-03-04", AVATARS.a),
  user("u-mgr1", "Tanvir Ahmed", "manager@caterpro.demo", "manager", "2026-01-18", AVATARS.b),
  user("u-adm1", "Farhana Karim", "admin@caterpro.demo", "admin", "2025-11-02", AVATARS.c),
  user("u-mgr2", "Rashed Chowdhury", "rashed@dhakafeast.example", "manager", "2026-04-22", AVATARS.d),
  user("u-mgr3", "Maliha Rahman", "maliha@greenfork.example", "manager", "2026-07-09"),
  user("u-cus2", "Arif Hossain", "arif@example.com", "customer", "2026-05-11"),
  user("u-cus3", "Sadia Islam", "sadia@example.com", "customer", "2026-08-27"),
  user("u-cus4", "Imran Kabir", "imran@example.com", "customer", "2026-10-03"),
  user("u-cus5", "Tasnim Akter", "tasnim@example.com", "customer", "2026-11-15", "", false),
];

export const BUSINESSES: Business[] = [
  { managerId: "u-mgr1", name: "Saffron Table Catering", email: "manager@caterpro.demo", description: "Wedding and banquet specialists known for slow-cooked kacchi and careful service.", phone: "01811-222333", address: "Banani, Dhaka", image: IMG.chef },
  { managerId: "u-mgr2", name: "Dhaka Feast Co.", email: "rashed@dhakafeast.example", description: "Corporate lunches and conference catering delivered on schedule.", phone: "01911-444555", address: "Motijheel, Dhaka", image: IMG.plated },
  { managerId: "u-mgr3", name: "Green Fork Kitchen", email: "maliha@greenfork.example", description: "Fresh, seasonal menus for birthdays, gardens and family tables.", phone: "01611-666777", address: "Dhanmondi, Dhaka", image: IMG.spread },
];
