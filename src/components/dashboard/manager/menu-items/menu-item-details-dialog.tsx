"use client";

import { useEffect, useState } from "react";
import { Calendar, Eye, Pencil, Tag } from "lucide-react";
import { StatusBadge } from "@/components/shared/common";
import { SafeImage } from "@/components/shared/safe-image";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/card";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import {
  ApiRequestError,
  MENU_CATEGORY_OPTIONS,
  getMenuItemById,
  type MenuCategory,
  type MenuItemRecord,
} from "@/lib/api";
import { day } from "@/lib/formatters";

interface MenuItemDetailsDialogProps {
  item: MenuItemRecord;
  disabled?: boolean;
  onEdit?: (item: MenuItemRecord) => void;
}

const CATEGORY_LABEL: Record<MenuCategory, string> = Object.fromEntries(
  MENU_CATEGORY_OPTIONS.map((o) => [o.value, o.label]),
) as Record<MenuCategory, string>;

export function MenuItemDetailsDialog({
  item,
  disabled = false,
  onEdit,
}: MenuItemDetailsDialogProps) {
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState<MenuItemRecord>(item);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setDetail(item);
  }, [item]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    setError("");

    getMenuItemById(item._id)
      .then((fresh) => {
        if (active) setDetail(fresh);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof ApiRequestError
            ? err.message
            : "Could not load menu item details.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [open, item._id]);

  const available = detail.isAvailable ?? true;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          aria-label={`View ${item.name}`}
          disabled={disabled}
        >
          <Eye />
        </Button>
      </DialogTrigger>
      <DialogContent title={detail.name} className="max-w-md">
        {loading ? (
          <div className="space-y-3" aria-busy="true">
            <Skeleton className="aspect-[16/9] w-full rounded-xl" />
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : (
          <div className="space-y-4">
            {error && (
              <p
                role="alert"
                className="rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
              >
                {error}
              </p>
            )}

            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border bg-muted">
              <SafeImage
                src={detail.image ?? ""}
                alt={detail.name}
                sizes="420px"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-gold/15 px-2.5 py-1 text-xs font-medium text-gold-ink">
                <Tag className="size-3" />
                {CATEGORY_LABEL[detail.category] ?? detail.category}
              </span>
              <StatusBadge status={available ? "available" : "unavailable"} />
            </div>

            <p className="text-sm leading-relaxed text-muted-foreground">
              {detail.description || "No description provided."}
            </p>

            <dl className="divide-y border-t text-sm">
              <div className="flex items-center justify-between gap-3 py-2">
                <dt className="flex items-center gap-1.5 text-muted-foreground">
                  <Calendar className="size-4 text-gold-ink" />
                  Created
                </dt>
                <dd className="font-medium">
                  {detail.createdAt ? day(detail.createdAt.slice(0, 10)) : "—"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2">
                <dt className="flex items-center gap-1.5 text-muted-foreground">
                  <Calendar className="size-4 text-gold-ink" />
                  Last updated
                </dt>
                <dd className="font-medium">
                  {detail.updatedAt ? day(detail.updatedAt.slice(0, 10)) : "—"}
                </dd>
              </div>
            </dl>

            {onEdit && (
              <div className="flex justify-end pt-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setOpen(false);
                    onEdit(detail);
                  }}
                >
                  <Pencil />
                  Edit menu item
                </Button>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
