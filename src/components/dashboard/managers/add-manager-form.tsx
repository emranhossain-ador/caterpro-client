"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Loader2 } from "lucide-react";
import { toast } from "react-toastify";
import { z } from "zod";
import { Field } from "@/components/shared/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput, fieldInvalid } from "@/components/forms/auth-field-helpers";
import { isValidPassword, PASSWORD_POLICY_MESSAGE } from "@/lib/password-policy";
import { mapAuthUserToManager, type BetterAuthListedUser, type ManagerRecord } from "./types";

const addManagerSchema = z.object({
  name: z.string().trim().min(2, "Enter the manager's full name"),
  email: z.string().trim().email("Enter a valid email address"),
  phoneNumber: z
    .string()
    .trim()
    .regex(/^(\+?88)?01\d{3}-?\d{6}$/, "Enter a valid Bangladeshi mobile number"),
  address: z.string().trim().max(200, "Keep address under 200 characters"),
  password: z.string().refine(isValidPassword, PASSWORD_POLICY_MESSAGE),
  confirmPassword: z.string().min(1, "Confirm the password"),
}).refine((values) => values.password === values.confirmPassword, {
  path: ["confirmPassword"],
  message: "Passwords do not match",
});

type AddManagerValues = z.infer<typeof addManagerSchema>;

interface AddManagerFormProps {
  onSuccess: (manager: ManagerRecord) => void;
  onCancel: () => void;
}

export function AddManagerForm({ onSuccess, onCancel }: AddManagerFormProps) {
  const [formError, setFormError] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AddManagerValues>({
    resolver: zodResolver(addManagerSchema),
    defaultValues: {
      name: "",
      email: "",
      phoneNumber: "",
      address: "",
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError("");

    try {
      const response = await fetch("/api/admin/managers", {
        method: "POST",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const result = await response.json().catch(() => null) as {
        success?: boolean;
        message?: string;
        data?: { user?: BetterAuthListedUser };
      } | null;

      if (!response.ok || !result?.success || !result.data?.user) {
        throw new Error(result?.message ?? "Could not create the Manager account. Please try again.");
      }

      const created = mapAuthUserToManager(result.data.user);
      toast.success("Catering manager added!");
      reset();
      onSuccess(created);
    } catch (error) {
      const message = error instanceof Error
        ? error.message
        : "Unable to reach the authentication server. Please try again.";
      setFormError(message);
      toast.error(message);
    }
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

      <p className="rounded-xl border bg-cream/80 px-3.5 py-2.5 text-xs text-muted-foreground dark:bg-muted/50">
        Set a 6–15 character password containing at least one number.
      </p>

      <div className="grid grid-cols-1 gap-3.5">
        <Field
          label="Manager name"
          htmlFor="mgr-name"
          error={errors.name?.message}
        >
          <Input
            placeholder="Tariq Hasan"
            {...fieldInvalid("mgr-name", errors.name)}
            {...register("name")}
          />
        </Field>

        <Field
          label="Email address"
          htmlFor="mgr-email"
          error={errors.email?.message}
        >
          <Input
            type="email"
            autoComplete="email"
            placeholder="manager@example.com"
            {...fieldInvalid("mgr-email", errors.email)}
            {...register("email")}
          />
        </Field>

        <Field label="Initial password" htmlFor="mgr-password" error={errors.password?.message}>
          <PasswordInput
            autoComplete="new-password"
            placeholder="Choose a password"
            {...fieldInvalid("mgr-password", errors.password)}
            {...register("password")}
          />
        </Field>

        <Field label="Confirm password" htmlFor="mgr-confirm-password" error={errors.confirmPassword?.message}>
          <PasswordInput
            autoComplete="new-password"
            placeholder="Repeat the password"
            {...fieldInvalid("mgr-confirm-password", errors.confirmPassword)}
            {...register("confirmPassword")}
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
            {...fieldInvalid("mgr-phone", errors.phoneNumber)}
            {...register("phoneNumber")}
          />
        </Field>

        <Field
          label="Address (optional)"
          htmlFor="mgr-address"
          error={errors.address?.message}
        >
          <Input
            placeholder="Banani, Dhaka"
            {...fieldInvalid("mgr-address", errors.address)}
            {...register("address")}
          />
        </Field>
      </div>

      <div className="flex flex-wrap justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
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
