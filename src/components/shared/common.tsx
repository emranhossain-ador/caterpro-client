"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useTheme } from "next-themes";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, Moon, Search, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { titleCase } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { SafeImage } from "./safe-image";

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn("flex items-center gap-2 font-serif text-xl font-semibold", className)}>
      <span className="relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-xl">
        <Image src="/assets/image/caterpro-mark.svg" alt="" width={36} height={36} priority />
      </span>
      CaterPro
    </Link>
  );
}

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  useEffect(() => setMounted(true), []);
  const dark = mounted && resolvedTheme === "dark";

  function toggleTheme() {
    const nextTheme = dark ? "light" : "dark";
    const root = document.documentElement;
    const rect = buttonRef.current?.getBoundingClientRect();
    const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
    const y = rect ? rect.top + rect.height / 2 : 48;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    const transitionDocument = document as Document & {
      startViewTransition?: (callback: () => void) => { finished: Promise<void> };
    };

    if (!transitionDocument.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTheme(nextTheme);
      return;
    }

    root.style.setProperty("--theme-reveal-x", `${x}px`);
    root.style.setProperty("--theme-reveal-y", `${y}px`);
    root.style.setProperty("--theme-reveal-radius", `${radius}px`);
    root.dataset.themeTransition = nextTheme;

    const transition = transitionDocument.startViewTransition(() => {
      flushSync(() => setTheme(nextTheme));
    });
    void transition.finished.finally(() => {
      delete root.dataset.themeTransition;
      root.style.removeProperty("--theme-reveal-x");
      root.style.removeProperty("--theme-reveal-y");
      root.style.removeProperty("--theme-reveal-radius");
    }).catch(() => undefined);
  }

  return (
    <Button
      ref={buttonRef}
      variant="outline"
      size="icon"
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      title={dark ? "Switch to light theme" : "Switch to dark theme"}
      onClick={toggleTheme}
      className={cn(
        "relative size-9 overflow-hidden rounded-full border bg-card shadow-sm transition-all duration-300 hover:scale-110 hover:shadow-md active:scale-95",
        dark
          ? "border-gold/40 text-gold shadow-[inset_0_1px_0_rgb(255_255_255/6%),0_4px_14px_-6px_rgb(242_177_66/50%)] hover:border-gold/70"
          : "border-primary/20 text-primary hover:border-primary/45 hover:bg-primary/5",
      )}
    >
      <motion.span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full blur-[6px]"
        animate={{ opacity: dark ? 0.55 : 0.12, scale: dark ? 1.15 : 0.78 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
        style={{
          background: dark
            ? "radial-gradient(circle at center, color-mix(in oklch, var(--amber) 62%, transparent), transparent 72%)"
            : "radial-gradient(circle at center, color-mix(in oklch, var(--primary) 45%, transparent), transparent 72%)",
        }}
      />
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={dark ? "sun" : "moon"}
          initial={{ opacity: 0, scale: 0.45, rotate: -70 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          exit={{ opacity: 0, scale: 0.45, rotate: 70 }}
          transition={{ duration: 0.24, ease: "easeOut" }}
          className="relative z-10 grid place-items-center"
        >
          {dark ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
        </motion.span>
      </AnimatePresence>
      <motion.span
        aria-hidden="true"
        className="pointer-events-none absolute right-[6px] top-[6px] z-10 size-[3px] rounded-full bg-gold"
        animate={{ opacity: dark ? 1 : 0, scale: dark ? 1 : 0 }}
        transition={{ duration: 0.2 }}
      />
    </Button>
  );
}

export function Avatar({ name, src, className }: { name: string; src?: string; className?: string }) {
  return (
    <span className={cn("relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-primary text-xs font-semibold text-white", className)}>
      {src ? <SafeImage src={src} alt={name} sizes="80px" /> : name.split(" ").map((p) => p[0]).slice(0, 2).join("")}
    </span>
  );
}

const TONES: Record<string, string> = {
  gold: "border border-gold/30 bg-gold/15 text-gold-ink",
  green: "border border-primary/20 bg-primary/10 text-primary",
  red: "border border-danger/20 bg-danger/10 text-danger",
  gray: "border border-border bg-muted text-muted-foreground",
};
const TONE_FOR: Record<string, string> = {
  pending: "gold", preparation: "gold", in_progress: "gold", unpaid: "gray", cancelled: "gray", refunded: "gray",
  confirmed: "green", completed: "green", paid: "green", successful: "green", active: "green", available: "green", visible: "green",
  published: "green", draft: "gold", archived: "gray",
  rejected: "red", failed: "red", inactive: "red", hidden: "red", unavailable: "gray",
};
export function StatusBadge({ status }: { status: string }) {
  return <span className={cn("inline-flex rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap", TONES[TONE_FOR[status] ?? "gray"])}>{titleCase(status)}</span>;
}

export function PageHeader({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="heading text-2xl sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ title, text, action }: { title: string; text: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed px-6 py-12 text-center">
      <span className="mb-4 grid size-12 place-items-center rounded-full bg-muted text-gold-ink"><Search className="size-5" /></span>
      <h2 className="font-semibold">{title}</h2>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function StatCard({ label, value, icon: Icon, hint }: { label: string; value: React.ReactNode; icon: React.ElementType; hint?: string }) {
  return (
    <Card className="min-w-0">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm text-muted-foreground">{label}</p>
        <Icon className="size-4.5 text-gold-ink" />
      </div>
      <p className="mt-2 text-2xl font-semibold tabular-nums break-words">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </Card>
  );
}

export function ConfirmDialog({ trigger, title, description, confirmLabel = "Confirm", destructive, onConfirm }:
  { trigger: React.ReactNode; title: string; description: string; confirmLabel?: string; destructive?: boolean; onConfirm: () => void }) {
  return (
    <Dialog>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent title={title} description={description} className="max-w-md">
        <div className="flex flex-wrap justify-end gap-2">
          <DialogClose asChild><Button variant="outline">Go back</Button></DialogClose>
          <DialogClose asChild>
            <Button variant={destructive ? "destructive" : "default"} onClick={onConfirm}>{confirmLabel}</Button>
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function SearchInput({ value, onChange, placeholder, className }: { value: string; onChange: (v: string) => void; placeholder: string; className?: string }) {
  return (
    <div className={cn("relative min-w-0 flex-1", className)}>
      <Search aria-hidden className="pointer-events-none absolute top-3 left-3.5 size-4 text-muted-foreground" />
      <Input type="search" aria-label={placeholder} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} className="pl-10" />
    </div>
  );
}

export function Pagination({ page, pages, onPage }: { page: number; pages: number; onPage: (p: number) => void }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pagination" className="mt-6 flex flex-wrap items-center justify-center gap-1">
      <Button variant="outline" size="icon" aria-label="Previous page" disabled={page === 1} onClick={() => onPage(page - 1)}><ChevronLeft /></Button>
      {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
        <Button key={n} size="icon" variant={n === page ? "default" : "ghost"} aria-current={n === page ? "page" : undefined} onClick={() => onPage(n)}>{n}</Button>
      ))}
      <Button variant="outline" size="icon" aria-label="Next page" disabled={page === pages} onClick={() => onPage(page + 1)}><ChevronRight /></Button>
    </nav>
  );
}

export function Field({ label, error, children, htmlFor, className }: { label: string; error?: string; htmlFor: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={htmlFor} className="text-sm font-medium">{label}</label>
      {children}
      {error && <p id={`${htmlFor}-error`} role="alert" className="text-xs text-danger">{error}</p>}
    </div>
  );
}
