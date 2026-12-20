"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import type { Category } from "@/lib/api";
import { CategoryForm } from "./category-form";

interface EditCategoryDialogProps {
  category: Category;
  onUpdated: (category: Category) => void;
}

export function EditCategoryDialog({ category, onUpdated }: EditCategoryDialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" aria-label={`Edit ${category.name}`}>
          <Pencil />
          Edit
        </Button>
      </DialogTrigger>
      <DialogContent
        title="Edit category"
        description="Saved through the CaterPro API and shown on this page."
      >
        <CategoryForm
          category={category}
          onCancel={() => setOpen(false)}
          onSuccess={(updated) => {
            onUpdated(updated);
            setOpen(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
