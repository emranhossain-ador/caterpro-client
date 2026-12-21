"use client";

import * as React from "react";
import { Checkbox as C, Switch as S, Tabs as T } from "radix-ui";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export function Checkbox({ className, ...props }: React.ComponentProps<typeof C.Root>) {
  return (
    <C.Root className={cn("grid size-4.5 shrink-0 place-items-center rounded-md border bg-card data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground", className)} {...props}>
      <C.Indicator><Check className="size-3" /></C.Indicator>
    </C.Root>
  );
}
/**
 * Radix sets `data-state="checked"` on the switch, but a `DialogTrigger asChild` wrapper
 * (see ConfirmDialog) overwrites it with the dialog's own `data-state="open"/"closed"`, so
 * `data-[state=checked]` styles never match. Strip the injected value and style off
 * `aria-checked`, which wrappers never touch.
 */
type SwitchProps = React.ComponentProps<typeof S.Root> & { "data-state"?: string };

export function Switch({ className, "data-state": _injected, ...props }: SwitchProps) {
  return (
    <S.Root className={cn("h-5 w-9 shrink-0 rounded-full bg-muted-foreground/40 p-0.5 transition-colors aria-checked:bg-primary", className)} {...props}>
      <S.Thumb className="block size-4 rounded-full bg-white transition-transform data-[state=checked]:translate-x-4" />
    </S.Root>
  );
}
export function Tabs({ tabs, value, onChange }: { tabs: { value: string; label: string }[]; value: string; onChange: (v: string) => void }) {
  return (
    <T.Root value={value} onValueChange={onChange}>
      <T.List className="flex max-w-full gap-1 overflow-x-auto rounded-full bg-muted p-1">
        {tabs.map((t) => (
          <T.Trigger key={t.value} value={t.value} className="rounded-full px-4 py-1.5 text-sm whitespace-nowrap text-muted-foreground data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-sm">
            {t.label}
          </T.Trigger>
        ))}
      </T.List>
    </T.Root>
  );
}
