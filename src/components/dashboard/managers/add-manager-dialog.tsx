"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { AddManagerForm } from "./add-manager-form";
import type { ManagerRecord } from "./types";

interface AddManagerDialogProps {
  onCreated: (manager: ManagerRecord) => void;
}

export function AddManagerDialog({ onCreated }: AddManagerDialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus />
          Add manager
        </Button>
      </DialogTrigger>
      <DialogContent
        title="Add catering manager"
        description="Creates a verified Better Auth account with the Manager role and default password."
        className="max-w-lg"
      >
        <AddManagerForm
          onCancel={() => setOpen(false)}
          onSuccess={(manager) => {
            onCreated(manager);
            setOpen(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
