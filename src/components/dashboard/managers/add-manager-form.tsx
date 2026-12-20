"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Check, Copy, KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Field } from "@/components/shared/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import {
  DEFAULT_MANAGER_PASSWORD,
  MANAGER_ROLE,
  mapAuthUserToManager,
  type BetterAuthListedUser,
  type ManagerRecord,
} from "./types";

const addManagerSchema = z.object({
  name: z.string().trim().min(2, "Enter the manager's full name"),
  email: z.string().trim().email("Enter a valid email address"),
  phoneNumber: z
    .string()
    .trim()
    .regex(/^(\+?88)?01\d{3}-?\d{6}$/, "Enter a valid Bangladeshi mobile number"),
  businessName: z.string().trim().min(2, "Enter the catering business name"),
  address: z.string().trim().max(200, "Keep address under 200 characters"),
});

type AddManagerValues = z.infer<typeof addManagerSchema>;

interface AddManagerFormProps {
  onSuccess: (manager: ManagerRecord) => void;
  onCancel?: () => void;
}

export function AddManagerForm({ onSuccess, onCancel }: AddManagerFormProps) {
  const [formError, setFormError] = useState("");
  const [copied, setCopied] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AddManagerValues>({
    resolver: zodResolver(addManagerSchema),
    defaultValues: {
      name: "",
      email: "",
      phoneNumber: "",
      businessName: "",
      address: "",
    },
  });

  async function copyPassword() {
    try {
      await navigator.clipboard.writeText(DEFAULT_MANAGER_PASSWORD);
      setCopied(true);
      toast.success("Default password copied");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy password");
    }
  }

  const onSubmit = handleSubmit(async (values) => {
    setFormError("");

    try {
      const { data, error } = await authClient.admin.createUser({
        name: values.name,
        email: values.email,
        password: DEFAULT_MANAGER_PASSWORD,
        role: MANAGER_ROLE,
        data: {
          phoneNumber: values.phoneNumber,
          businessName: values.businessName,
          address: values.address || "Dhaka",
        },
      });

      if (error) {
        const message = error.message || "Could not create catering manager.";
        if (/exist|duplicate|already/i.test(message)) {
          setError("email", { message: "This email is already registered." });
        } else {
          setFormError(message);
        }
        toast.error("Failed to add manager", { description: message });
        return;
      }

      const created = data?.user
        ? mapAuthUserToManager(data.user as BetterAuthListedUser)
        : mapAuthUserToManager({
          id: crypto.randomUUID(),
          name: values.name,
          email: values.email,
          role: MANAGER_ROLE,
          phoneNumber: values.phoneNumber,
          businessName: values.businessName,
          address: values.address || "Dhaka",
          banned: false,
          createdAt: new Date().toISOString(),
        });

      toast.success("Catering manager added!", {
        description: `${created.email} can sign in with default password ${DEFAULT_MANAGER_PASSWORD}.`,
        duration: 6000,
      });

      reset();
      onSuccess(created);
    } catch {
      const message = "Unable to reach the authentication server. Please try again.";
      setFormError(message);
      toast.error("Failed to add manager", { description: message });
    }
  });

  const invalid = (id: string, err?: { message?: string }) => ({
    id,
    "aria-invalid": !!err,
    "aria-describedby": err ? `${id}-error` : undefined,
  });

  return (
    <form noValidate onSubmit={onSubmit} className="space-y-4">
      {formError && (
        <p
          role="alert"
          className="rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
        >
          {formError}
        </p>
      )}

      <div className="flex items-center justify-between gap-3 rounded-xl border bg-cream/80 px-3.5 py-2.5 text-sm dark:bg-muted/50">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <KeyRound className="size-4" />
          </span>
          <div>
            <p className="text-xs text-muted-foreground">Role: Manager · Default password</p>
            <p className="font-mono text-sm font-semibold tracking-wider">
              {DEFAULT_MANAGER_PASSWORD}
            </p>
          </div>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={copyPassword}>
          {copied ? <Check className="text-primary" /> : <Copy />}
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <Field
          label="Manager name"
          htmlFor="mgr-name"
          error={errors.name?.message}
          className="sm:col-span-2"
        >
          <Input
            placeholder="Tariq Hasan"
            {...invalid("mgr-name", errors.name)}
            {...register("name")}
          />
        </Field>

        <Field
          label="Email address"
          htmlFor="mgr-email"
          error={errors.email?.message}
          className="sm:col-span-2"
        >
          <Input
            type="email"
            placeholder="manager@example.com"
            {...invalid("mgr-email", errors.email)}
            {...register("email")}
          />
        </Field>

        <Field
          label="Contact number"
          htmlFor="mgr-phone"
          error={errors.phoneNumber?.message}
        >
          <Input
            type="tel"
            placeholder="01712-345678"
            minLength={10}
            {...invalid("mgr-phone", errors.phoneNumber)}
            {...register("phoneNumber")}
          />
        </Field>

        <Field
          label="Business name"
          htmlFor="mgr-business"
          error={errors.businessName?.message}
        >
          <Input
            placeholder="Royal Feast Catering"
            {...invalid("mgr-business", errors.businessName)}
            {...register("businessName")}
          />
        </Field>

        <Field
          label="Address (optional)"
          htmlFor="mgr-address"
          error={errors.address?.message}
          className="sm:col-span-2"
        >
          <Input
            placeholder="Banani, Dhaka"
            {...invalid("mgr-address", errors.address)}
            {...register("address")}
          />
        </Field>
      </div>

      <div className="flex flex-wrap justify-end gap-2 pt-2">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="animate-spin" />
              Creating manager…
            </>
          ) : (
            "Create manager"
          )}
        </Button>
      </div>
    </form>
  );
}
