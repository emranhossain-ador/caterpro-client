"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Check, Copy, KeyRound, Loader2 } from "lucide-react";
import { toast } from "react-toastify";
import { z } from "zod";
import { Field } from "@/components/shared/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import {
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
  address: z.string().trim().max(200, "Keep address under 200 characters"),
});

type AddManagerValues = z.infer<typeof addManagerSchema>;

const PASSWORD_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

function createTemporaryPassword(): string {
  const randomValues = crypto.getRandomValues(new Uint8Array(15));
  return Array.from(randomValues, (value, index) =>
    index === 0 ? String(value % 10) : PASSWORD_ALPHABET[value % PASSWORD_ALPHABET.length],
  ).join("");
}

interface AddManagerFormProps {
  onSuccess: (manager: ManagerRecord) => void;
  onCancel: () => void;
}

export function AddManagerForm({ onSuccess, onCancel }: AddManagerFormProps) {
  const [formError, setFormError] = useState("");
  const [copied, setCopied] = useState(false);
  const [temporaryPassword, setTemporaryPassword] = useState<string | null>(null);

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
      address: "",
    },
  });

  async function copyPassword() {
    if (!temporaryPassword) return;
    try {
      await navigator.clipboard.writeText(temporaryPassword);
      setCopied(true);
      toast.success("Temporary password copied");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy password");
    }
  }

  const onSubmit = handleSubmit(async (values) => {
    setFormError("");

    try {
      const password = createTemporaryPassword();
      const { data, error } = await authClient.admin.createUser({
        name: values.name,
        email: values.email,
        password,
        role: MANAGER_ROLE,
        data: {
          phoneNumber: values.phoneNumber,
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
        toast.error("Failed to add manager");
        return;
      }

      if (!data?.user) {
        throw new Error("The authentication server did not return the created manager account.");
      }
      const created = mapAuthUserToManager(data.user as BetterAuthListedUser);

      setTemporaryPassword(password);
      toast.success("Catering manager added!", { autoClose: 6000 });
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

  const invalid = (id: string, err?: { message?: string }) => ({
    id,
    "aria-invalid": !!err,
    "aria-describedby": err ? `${id}-error` : undefined,
  });

  if (temporaryPassword) {
    return (
      <div role="status" className="space-y-4">
        <p className="text-sm font-medium">Manager account created successfully.</p>
        <div className="space-y-2 rounded-xl border bg-cream/80 p-3.5 text-sm dark:bg-muted/50">
          <p className="text-xs text-muted-foreground">One-time temporary password</p>
          <div className="flex items-center justify-between gap-3">
            <code className="break-all font-mono font-semibold">{temporaryPassword}</code>
            <Button type="button" variant="outline" size="sm" onClick={() => void copyPassword()}>
              {copied ? <Check className="text-primary" /> : <Copy />}
              {copied ? "Copied" : "Copy"}
            </Button>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Share this password with the manager securely. It will not be shown again.
        </p>
        <div className="flex justify-end">
          <Button type="button" onClick={onCancel}>Done</Button>
        </div>
      </div>
    );
  }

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

      <p className="flex items-center gap-2 rounded-xl border bg-cream/80 px-3.5 py-2.5 text-xs text-muted-foreground dark:bg-muted/50">
        <KeyRound className="size-4 shrink-0 text-primary" />
        A unique temporary password will be generated after the account is created.
      </p>

      <div className="grid grid-cols-1 gap-3.5">
        <Field
          label="Manager name"
          htmlFor="mgr-name"
          error={errors.name?.message}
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
          label="Address (optional)"
          htmlFor="mgr-address"
          error={errors.address?.message}
        >
          <Input
            placeholder="Banani, Dhaka"
            {...invalid("mgr-address", errors.address)}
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
