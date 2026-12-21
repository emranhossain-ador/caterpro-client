"use client";

import { Pencil, Trash2 } from "lucide-react";
import { ConfirmDialog, EmptyState, StatusBadge } from "@/components/shared/common";
import { SafeImage } from "@/components/shared/safe-image";
import { Button } from "@/components/ui/button";
import { Table } from "@/components/ui/card";
import { Switch } from "@/components/ui/controls";
import { MENU_CATEGORY_OPTIONS, type MenuCategory, type MenuItemRecord } from "@/lib/api";
import { day } from "@/lib/formatters";
import { MenuItemDetailsDialog } from "./menu-item-details-dialog";

interface MenuItemsTableProps {
  items: MenuItemRecord[];
  busyId: string | null;
  onEdit: (item: MenuItemRecord) => void;
  onToggleAvailable: (item: MenuItemRecord) => void;
  onDelete: (item: MenuItemRecord) => void;
}

const CATEGORY_LABEL: Record<MenuCategory, string> = Object.fromEntries(
  MENU_CATEGORY_OPTIONS.map((o) => [o.value, o.label]),
) as Record<MenuCategory, string>;

export function MenuItemsTable({
  items,
  busyId,
  onEdit,
  onToggleAvailable,
  onDelete,
}: MenuItemsTableProps) {
  if (!items.length) {
    return (
      <EmptyState
        title="No menu items found"
        text="Click Create new to add your first appetizer, main course, dessert, or beverage."
      />
    );
  }

  return (
    <Table>
      <thead>
        <tr>
          <th>Menu Item</th>
          <th>Category</th>
          <th>Status</th>
          <th>Available</th>
          <th>Added</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        {items.map((item) => {
          const busy = busyId === item._id;
          const available = item.isAvailable ?? true;

          return (
            <tr key={item._id}>
              <td>
                <div className="flex min-w-56 items-center gap-3">
                  <span className="relative size-12 shrink-0 overflow-hidden rounded-lg border bg-muted">
                    <SafeImage src={item.image ?? ""} alt={item.name} sizes="48px" />
                  </span>
                  <span className="min-w-0 font-medium">
                    {item.name}
                    {item.description && (
                      <span className="block max-w-xs truncate text-xs font-normal text-muted-foreground">
                        {item.description}
                      </span>
                    )}
                  </span>
                </div>
              </td>
              <td className="whitespace-nowrap">
                <span className="inline-flex rounded-full bg-gold/15 px-2.5 py-1 text-xs font-medium text-gold-ink">
                  {CATEGORY_LABEL[item.category] ?? item.category}
                </span>
              </td>
              <td>
                <StatusBadge status={available ? "available" : "unavailable"} />
              </td>
              <td>
                <Switch
                  checked={available}
                  disabled={busy}
                  aria-label={`Available: ${item.name}`}
                  onCheckedChange={() => onToggleAvailable(item)}
                />
              </td>
              <td className="whitespace-nowrap text-muted-foreground">
                {item.createdAt ? day(item.createdAt.slice(0, 10)) : "—"}
              </td>
              <td>
                <div className="flex items-center gap-1">
                  <MenuItemDetailsDialog
                    item={item}
                    disabled={busy}
                    onEdit={onEdit}
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={`Edit ${item.name}`}
                    disabled={busy}
                    onClick={() => onEdit(item)}
                  >
                    <Pencil />
                  </Button>
                  <ConfirmDialog
                    destructive
                    title={`Delete ${item.name}?`}
                    description="This permanently removes the menu item. Items used by a package cannot be deleted."
                    confirmLabel="Delete"
                    trigger={
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label={`Delete ${item.name}`}
                        disabled={busy}
                      >
                        <Trash2 />
                      </Button>
                    }
                    onConfirm={() => onDelete(item)}
                  />
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </Table>
  );
}
