"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import type { Category } from "@/lib/api";
import { CategoryForm } from "./category-form";

interface AddCategoryDialogProps {
  onCreated: (category: Category) => void;
}

export function AddCategoryDialog({ onCreated }: AddCategoryDialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus />
          Create category
        </Button>
      </DialogTrigger>
      <DialogContent
        title="Create category"
        description="Saved through the CaterPro API and shown on this page."
      >
        <CategoryForm
          onCancel={() => setOpen(false)}
          onSuccess={(category) => {
            onCreated(category);
            setOpen(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
