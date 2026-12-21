"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Search, UtensilsCrossed, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/controls";
import { Input } from "@/components/ui/input";
import { SafeImage } from "@/components/shared/safe-image";
import type { MenuItemRecord } from "@/lib/api";

interface MenuItemsMultiSelectProps {
  items: MenuItemRecord[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  error?: string;
}

export function MenuItemsMultiSelect({
  items,
  selectedIds,
  onChange,
  error,
}: MenuItemsMultiSelectProps) {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter((item) => item.name.toLowerCase().includes(term));
  }, [items, search]);

  useEffect(() => {
    if (!open) return;

    function closeOnOutsideClick(event: PointerEvent) {
      if (!dropdownRef.current?.contains(event.target as Node)) setOpen(false);
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  function toggle(id: string) {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((selectedId) => selectedId !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium">Menu items ({selectedIds.length} selected)</span>
        {selectedIds.length > 0 && (
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange([])}>
            Clear all
          </Button>
        )}
      </div>

      <div ref={dropdownRef} className="relative">
        <Button
          type="button"
          variant="outline"
          aria-expanded={open}
          aria-controls="package-menu-items-dropdown"
          aria-invalid={!!error}
          onClick={() => setOpen((isOpen) => !isOpen)}
          className="h-11 w-full justify-between rounded-xl px-3.5 text-left font-normal"
        >
          <span className="truncate text-muted-foreground">
            {selectedIds.length ? `${selectedIds.length} menu items selected` : "Choose menu items"}
          </span>
          <ChevronDown className={`size-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
        </Button>

        {open && (
          <div id="package-menu-items-dropdown" className="absolute bottom-[calc(100%+0.5rem)] z-30 flex max-h-[min(22rem,50dvh)] w-full flex-col overflow-hidden rounded-xl border bg-card shadow-xl animate-[pop_.15s_ease]">
            {items.length ? (
              <>
                {items.length > 5 && (
                  <div className="relative border-b p-2">
                    <Search aria-hidden className="pointer-events-none absolute top-4.5 left-4.5 size-4 text-muted-foreground" />
                    <Input
                      type="search"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search menu items..."
                      aria-label="Search menu items"
                      className="h-9 pl-9"
                    />
                  </div>
                )}

                <div role="group" aria-label="Available menu items" className="min-h-0 flex-1 overflow-y-auto p-1.5">
                  {!filtered.length ? (
                    <p className="px-3 py-6 text-center text-sm text-muted-foreground">
                      No menu items match &ldquo;{search}&rdquo;.
                    </p>
                  ) : (
                    filtered.map((item) => {
                      const checked = selectedIds.includes(item._id);
                      return (
                        <label
                          key={item._id}
                          className="flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 transition-colors hover:bg-muted/70"
                        >
                          <span className="relative size-11 shrink-0 overflow-hidden rounded-lg bg-muted">
                            <SafeImage src={item.image ?? ""} alt={item.name} sizes="44px" />
                          </span>
                          <span className="min-w-0 flex-1 truncate text-sm font-medium">{item.name}</span>
                          <Checkbox
                            checked={checked}
                            aria-label={`Select ${item.name}`}
                            onCheckedChange={() => toggle(item._id)}
                          />
                        </label>
                      );
                    })
                  )}
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center gap-3 px-4 py-6 text-center">
                <span className="grid size-10 place-items-center rounded-full bg-muted text-muted-foreground">
                  <UtensilsCrossed className="size-5" />
                </span>
                <div>
                  <p className="text-sm font-medium">No menu items found</p>
                  <p className="mt-1 text-xs text-muted-foreground">Add menu items to your manager profile first.</p>
                </div>
                <Button asChild size="sm" variant="outline">
                  <Link href="/dashboard/manager/menu-items">Manage menu items</Link>
                </Button>
              </div>
            )}
          </div>
        )}
      </div>

      {selectedIds.length > 0 && items.length > 0 && (
        <div className="flex flex-wrap gap-1.5" aria-label="Selected menu items">
          {items.filter((item) => selectedIds.includes(item._id)).map((item) => (
            <span key={item._id} className="inline-flex max-w-full items-center gap-1.5 rounded-full border bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
              <span className="truncate">{item.name}</span>
              <button
                type="button"
                aria-label={`Remove ${item.name}`}
                onClick={() => toggle(item._id)}
                className="grid size-4 shrink-0 place-items-center rounded-full hover:bg-primary/15"
              >
                <X className="size-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {error && <p role="alert" className="text-xs text-danger">{error}</p>}
    </div>
  );
}
