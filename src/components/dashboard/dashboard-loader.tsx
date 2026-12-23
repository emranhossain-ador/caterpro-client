import { Logo } from "@/components/shared/common";
import { cn } from "@/lib/utils";

export function DashboardLoader({
  title = "Preparing your workspace",
  message = "Loading your dashboard and latest updates…",
  className,
}: {
  title?: string;
  message?: string;
  className?: string;
}) {
  return (
    <main
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={cn(
        "fixed inset-0 z-[100] grid min-h-dvh place-items-center overflow-hidden bg-background px-5 text-foreground",
        className,
      )}
    >
      <div aria-hidden="true" className="dashboard-loader-aura dashboard-loader-aura-one" />
      <div aria-hidden="true" className="dashboard-loader-aura dashboard-loader-aura-two" />

      <section className="relative z-10 flex w-full max-w-sm flex-col items-center rounded-[2rem] border border-border/80 bg-card/85 px-8 py-9 text-center shadow-[0_28px_90px_-42px_var(--shadow-color)] backdrop-blur-xl sm:px-10">
        <Logo className="text-foreground" />

        <div className="relative mt-9 grid size-28 place-items-center" aria-hidden="true">
          <span className="absolute inset-1 rounded-full border border-primary/15" />
          <span className="absolute inset-0 rounded-full border border-transparent border-t-primary border-r-primary/45 dashboard-loader-orbit" />
          <span className="absolute inset-3 rounded-full border border-transparent border-b-gold border-l-gold/40 dashboard-loader-orbit-reverse" />
          <span className="absolute size-12 rounded-full bg-primary/10 blur-lg dashboard-loader-pulse" />
          <span className="relative size-3 rounded-full bg-primary shadow-[0_0_24px_color-mix(in_oklch,var(--primary)_70%,transparent)]" />
        </div>

        <h1 className="heading mt-6 text-2xl">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{message}</p>

        <div className="mt-7 h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
          <span className="dashboard-loader-progress block h-full w-2/5 rounded-full bg-linear-to-r from-primary/35 via-primary to-gold" />
        </div>
        <span className="sr-only">Please wait</span>
      </section>
    </main>
  );
}
