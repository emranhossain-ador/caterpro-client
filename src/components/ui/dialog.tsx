"use client";

import * as React from "react";
import { Dialog as D } from "radix-ui";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export const Dialog = D.Root;
export const DialogTrigger = D.Trigger;
export const DialogClose = D.Close;

const overlay = "fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] animate-[fade_.2s_ease]";

export function DialogContent({ className, title, description, children, side }:
  { className?: string; title: string; description?: string; children: React.ReactNode; side?: "left" | "right" }) {
  return (
    <D.Portal>
      <D.Overlay className={overlay} />
      <D.Content
        aria-describedby={undefined}
        className={cn(
          "fixed z-50 overflow-y-auto bg-card p-6 shadow-2xl",
          side
            ? cn("inset-y-0 w-[min(19rem,85vw)]", side === "left" ? "left-0 animate-[slide-left_.25s_ease]" : "right-0 animate-[slide-right_.25s_ease]")
            : "top-1/2 left-1/2 max-h-[90dvh] w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-2xl border animate-[pop_.2s_ease]",
          className,
        )}
      >
        <D.Title className="pr-8 text-lg font-semibold">{title}</D.Title>
        {description && <D.Description className="mt-1 text-sm text-muted-foreground">{description}</D.Description>}
        <div className="mt-4">{children}</div>
        <D.Close className="absolute top-4 right-4 rounded-full p-1.5 hover:bg-muted" aria-label="Close">
          <X className="size-4" />
        </D.Close>
      </D.Content>
    </D.Portal>
  );
}
