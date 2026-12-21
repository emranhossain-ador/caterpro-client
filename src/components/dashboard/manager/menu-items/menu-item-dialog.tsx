"use client";

import { Dialog, DialogContent } from "@/components/ui/dialog";
import type { MenuItemRecord } from "@/lib/api";
import { MenuItemForm } from "./menu-item-form";

interface MenuItemDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  managerId: string;
  editing?: MenuItemRecord | null;
  onSaved: (item: MenuItemRecord) => void;
}

export function MenuItemDialog({
  open,
  onOpenChange,
  managerId,
  editing,
  onSaved,
}: MenuItemDialogProps) {
  const isEdit = !!editing;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={isEdit ? `Edit ${editing.name}` : "Create menu item"}
        description={
          isEdit
            ? "Update this dish or drink in your catering menu library."
            : "Add a new dish or drink to your catering menu library."
        }
        className="max-w-lg"
      >
        <MenuItemForm
          key={editing?._id ?? "new"}
          managerId={managerId}
          initial={editing ?? undefined}
          onCancel={() => onOpenChange(false)}
          onSuccess={(saved) => {
            onSaved(saved);
            onOpenChange(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
