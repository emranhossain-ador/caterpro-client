"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/login", label: "Login" },
  { href: "/register", label: "Register" },
] as const;

export function AuthModeSwitch() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Authentication"
      className="mb-6 grid grid-cols-2 gap-1 rounded-full border bg-muted/70 p-1"
    >
      {ITEMS.map((item) => {
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-full px-4 py-2 text-center text-sm font-medium transition-all",
              active
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
