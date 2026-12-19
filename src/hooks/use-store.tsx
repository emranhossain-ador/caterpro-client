"use client";

/**
 * Demo state persisted to localStorage. Each action maps to one future API call,
 * so pages can keep their code when this is replaced by server data.
 */
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { BOOKINGS } from "@/data/mock-bookings";
import { CATEGORIES } from "@/data/mock-categories";
import { NOTIFICATIONS } from "@/data/mock-content";
import { PACKAGES } from "@/data/mock-packages";
import { TRANSACTIONS } from "@/data/mock-transactions";
import { BUSINESSES, USERS } from "@/data/mock-users";
import { signOut as authSignOut, useSession } from "@/lib/auth-client";
import { canCancel, canRespond, nextStatus } from "@/services/booking.service";
import type { Booking, Business, CateringPackage, Category, Role, Transaction, User } from "@/types";

const SEED = {
  sessionId: null as string | null,
  users: USERS, businesses: BUSINESSES, categories: CATEGORIES, packages: PACKAGES,
  bookings: BOOKINGS, transactions: TRANSACTIONS, notifications: NOTIFICATIONS,
  wishlist: {} as Record<string, string[]>,
};
type State = typeof SEED;
const KEY = "caterpro-demo-v1";

function useStoreValue() {
  const [state, setState] = useState<State>(SEED);
  const [storageReady, setStorageReady] = useState(false);
  const { data: session, isPending: sessionPending } = useSession();

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) setState({ ...SEED, ...JSON.parse(saved) });
    } catch { /* storage unavailable or corrupt: keep seed data */ }
    setStorageReady(true);
  }, []);

  useEffect(() => {
    if (!storageReady) return;
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* quota: demo keeps working in memory */ }
  }, [state, storageReady]);

  const actions = useMemo(() => {
    const patch = (fn: (s: State) => Partial<State>) => setState((s) => ({ ...s, ...fn(s) }));
    const upsert = <T,>(list: T[], item: T, key: (x: T) => string) =>
      list.some((x) => key(x) === key(item)) ? list.map((x) => (key(x) === key(item) ? item : x)) : [item, ...list];
    const editBooking = (id: string, fn: (b: Booking) => Booking) =>
      patch((s) => ({ bookings: s.bookings.map((b) => (b.id === id ? fn(b) : b)) }));

    return {
      signIn: (id: string) => patch(() => ({ sessionId: id })),
      signOut: () => {
        patch(() => ({ sessionId: null }));
        void authSignOut().catch(() => { /* ignore if no active Better Auth session */ });
      },
      register: (user: User) => patch((s) => ({ users: [...s.users, user], sessionId: user.id })),
      saveUser: (user: User) => patch((s) => ({ users: upsert(s.users, user, (u) => u.id) })),
      saveBusiness: (b: Business) => patch((s) => ({ businesses: upsert(s.businesses, b, (x) => x.managerId) })),
      createBooking: (b: Booking) => patch((s) => ({ bookings: [b, ...s.bookings] })),
      cancelBooking: (id: string) => editBooking(id, (b) => (canCancel(b) ? { ...b, status: "cancelled" } : b)),
      respond: (id: string, accept: boolean) =>
        editBooking(id, (b) => (canRespond(b) ? { ...b, status: accept ? "confirmed" : "rejected" } : b)),
      advanceEvent: (id: string) => editBooking(id, (b) => ({ ...b, status: nextStatus(b.status) ?? b.status })),
      /** Stands in for the backend's gateway verification. No dashboard exposes a "mark paid" control. */
      recordPayment: (t: Transaction) =>
        patch((s) => ({
          transactions: [t, ...s.transactions],
          bookings: t.status === "successful"
            ? s.bookings.map((b) => (b.id === t.bookingId ? { ...b, paymentStatus: "paid" } : b))
            : s.bookings,
        })),
      savePackage: (p: CateringPackage) => patch((s) => ({ packages: upsert(s.packages, p, (x) => x.id) })),
      deletePackage: (id: string) => patch((s) => ({ packages: s.packages.filter((p) => p.id !== id) })),
      saveCategory: (c: Category) => patch((s) => ({ categories: upsert(s.categories, c, (x) => x.id) })),
      deleteCategory: (id: string) => patch((s) => ({ categories: s.categories.filter((c) => c.id !== id) })),
      toggleWish: (userId: string, packageId: string) =>
        patch((s) => {
          const list = s.wishlist[userId] ?? [];
          return { wishlist: { ...s.wishlist, [userId]: list.includes(packageId) ? list.filter((x) => x !== packageId) : [...list, packageId] } };
        }),
      readNotifications: (role: Role) =>
        patch((s) => ({ notifications: s.notifications.map((n) => (n.role === role ? { ...n, read: true } : n)) })),
      reset: () => setState(SEED),
    };
  }, []);

  const authUser = useMemo<User | null>(() => {
    const u = session?.user;
    if (!u) return null;
    const rawRole = (u as { role?: string }).role;
    const role: Role =
      rawRole === "admin" || rawRole === "manager" || rawRole === "customer"
        ? rawRole
        : "customer";
    const phoneNumber = (u as { phoneNumber?: string | null }).phoneNumber ?? undefined;
    const address = (u as { address?: string | null }).address ?? undefined;
    const joined = u.createdAt
      ? new Date(u.createdAt).toISOString().slice(0, 10)
      : new Date().toISOString().slice(0, 10);
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      role,
      active: true,
      avatar: u.image ?? undefined,
      phone: phoneNumber,
      address,
      joined,
    };
  }, [session]);

  const demoUser = state.users.find((u) => u.id === state.sessionId && u.active) ?? null;
  const user = authUser ?? demoUser;
  const ready = storageReady && !sessionPending;
  return { ...state, ...actions, user, ready };
}

const StoreContext = createContext<ReturnType<typeof useStoreValue> | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const value = useStoreValue();
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
