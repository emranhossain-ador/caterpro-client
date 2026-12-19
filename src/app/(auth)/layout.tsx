import Link from "next/link";
import { ArrowLeft, BadgeCheck, CreditCard, ReceiptText } from "lucide-react";
import { AuthModeSwitch } from "@/components/forms/auth-mode-switch";
import { Logo, ThemeToggle } from "@/components/shared/common";
import { SafeImage } from "@/components/shared/safe-image";
import { IMG } from "@/lib/images";

const HIGHLIGHTS = [
  { icon: BadgeCheck, title: "Verified partners", text: "Admin-authorised caterers across Dhaka." },
  { icon: ReceiptText, title: "Fixed per-person price", text: "Clear menus with zero hidden charges." },
  { icon: CreditCard, title: "Pay after your event", text: "No advance payment when sending a request." },
] as const;

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh grid-cols-1 bg-cream lg:grid-cols-[1.05fr_1fr] dark:bg-background">
      {/* Desktop editorial showcase panel */}
      <aside className="relative hidden overflow-hidden bg-[#101b18] lg:flex lg:flex-col lg:justify-between">
        <SafeImage
          src={IMG.weddingTable}
          alt="Elegantly set catering reception table"
          sizes="52vw"
          priority
          className="object-cover"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-linear-to-t from-[#0d1915] via-[#0d1915]/55 to-[#0d1915]/35"
        />
        <div
          aria-hidden
          className="absolute top-12 right-12 size-40 rounded-full border border-[#d5a85b]/30"
        />

        <div className="relative z-10 flex items-center justify-between p-10">
          <Logo className="text-white" />
          <span className="rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-medium text-white/90 backdrop-blur-md">
            Catering Management
          </span>
        </div>

        <div className="relative z-10 max-w-xl p-10 pb-12 text-white">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#d5a85b]">
            Curated Events &amp; Hospitality
          </p>
          <h2 className="heading text-4xl leading-[1.12] text-white xl:text-[2.75rem]">
            Good food, well planned, remembered for years.
          </h2>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-white/75">
            From intimate family dinners to grand wedding receptions, plan your menu,
            track progress, and celebrate with confidence.
          </p>

          <ul className="mt-8 grid gap-3 border-t border-white/15 pt-6">
            {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex items-start gap-3">
                <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full border border-[#d5a85b]/40 bg-[#d5a85b]/15 text-[#d5a85b]">
                  <Icon className="size-4" />
                </span>
                <div>
                  <p className="text-sm font-medium text-white">{title}</p>
                  <p className="text-xs text-white/70">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </aside>

      {/* Form column */}
      <div className="relative flex min-w-0 flex-col">
        <header className="flex items-center justify-between gap-3 px-5 py-4 sm:px-8 sm:py-5">
          <div className="lg:hidden">
            <Logo />
          </div>
          <Link
            href="/"
            className="hidden items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground lg:inline-flex"
          >
            <ArrowLeft className="size-4" />
            Back to home
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/packages"
              className="hidden rounded-full px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:inline-flex"
            >
              Browse packages
            </Link>
            <ThemeToggle />
          </div>
        </header>

        <main id="main" className="flex flex-1 flex-col items-center justify-center px-4 pb-10 sm:px-8">
          {/* Compact mobile banner */}
          <div className="relative mb-5 h-28 w-full max-w-lg overflow-hidden rounded-2xl lg:hidden">
            <SafeImage src={IMG.banquet} alt="Catered banquet table" sizes="100vw" />
            <div className="absolute inset-0 bg-linear-to-r from-[#0d1915]/85 via-[#0d1915]/50 to-transparent" />
            <div className="absolute inset-0 flex flex-col justify-center p-5 text-white">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#d5a85b]">
                CaterPro Events
              </p>
              <p className="heading mt-0.5 max-w-xs text-lg leading-snug">
                Good food, well planned, remembered for years.
              </p>
            </div>
          </div>

          <div className="w-full max-w-lg rounded-3xl border bg-card p-6 shadow-xl shadow-black/[0.04] sm:p-8 dark:shadow-black/30">
            <AuthModeSwitch />
            {children}
          </div>

          <p className="mt-5 text-center text-xs text-muted-foreground lg:hidden">
            <Link href="/" className="inline-flex items-center gap-1 hover:text-foreground">
              <ArrowLeft className="size-3.5" />
              Back to CaterPro home
            </Link>
          </p>
        </main>
      </div>
    </div>
  );
}
