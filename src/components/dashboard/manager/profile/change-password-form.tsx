"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { Check, KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { PasswordInput, fieldInvalid } from "@/components/forms/auth-field-helpers";
import { Field } from "@/components/shared/common";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/controls";
import { authClient } from "@/lib/auth-client";

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    newPassword: z
      .string()
      .min(6, "At least 6 characters")
      .max(15, "At most 15 characters")
      .regex(/\d/, "Include at least one number"),
    confirmPassword: z.string().min(1, "Confirm your new password"),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  })
  .refine((v) => v.currentPassword !== v.newPassword, {
    path: ["newPassword"],
    message: "New password must differ from current password",
  });

type ChangePasswordValues = z.infer<typeof changePasswordSchema>;

export function ChangePasswordForm() {
  const [revokeOtherSessions, setRevokeOtherSessions] = useState(true);
  const [formError, setFormError] = useState("");

  const {
    register,
    handleSubmit,
    control,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const newPasswordValue = useWatch({ control, name: "newPassword" }) ?? "";
  const checks = [
    { label: "6–15 chars", ok: newPasswordValue.length >= 6 && newPasswordValue.length <= 15 },
    { label: "Contains a number", ok: /\d/.test(newPasswordValue) },
  ];

  const onSubmit = handleSubmit(async (values) => {
    setFormError("");

    try {
      const { error } = await authClient.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
        revokeOtherSessions,
      });

      if (error) {
        const message = error.message || "Could not update your password.";
        if (/current|invalid|incorrect/i.test(message)) {
          setError("currentPassword", { message: "Current password is incorrect." });
        } else {
          setFormError(message);
        }
        toast.error("Password change failed", { description: message });
        return;
      }

      reset();
      toast.success("Password updated!", {
        description: revokeOtherSessions
          ? "Your password changed and other sessions were signed out."
          : "Your password has been updated.",
      });
    } catch {
      const message = "Unable to reach the authentication server. Please try again.";
      setFormError(message);
      toast.error("Password change failed", { description: message });
    }
  });

  return (
    <Card className="w-full">
      <div className="mb-4">
        <CardTitle className="mb-1 flex items-center gap-2">
          <KeyRound className="size-4.5 text-primary" />
          Change password
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Update your Better Auth login password. Default manager passwords should be changed right away.
        </p>
      </div>

      <form noValidate className="space-y-4" onSubmit={onSubmit}>
        {formError && (
          <p
            role="alert"
            className="rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
          >
            {formError}
          </p>
        )}

        <Field
          label="Current password"
          htmlFor="mgr-current-password"
          error={errors.currentPassword?.message}
        >
          <PasswordInput
            autoComplete="current-password"
            placeholder="Enter current password"
            {...fieldInvalid("mgr-current-password", errors.currentPassword)}
            {...register("currentPassword")}
          />
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            label="New password"
            htmlFor="mgr-new-password"
            error={errors.newPassword?.message}
          >
            <PasswordInput
              autoComplete="new-password"
              placeholder="6–15 chars"
              {...fieldInvalid("mgr-new-password", errors.newPassword)}
              {...register("newPassword")}
            />
          </Field>

          <Field
            label="Confirm new password"
            htmlFor="mgr-confirm-password"
            error={errors.confirmPassword?.message}
          >
            <PasswordInput
              autoComplete="new-password"
              placeholder="Repeat password"
              {...fieldInvalid("mgr-confirm-password", errors.confirmPassword)}
              {...register("confirmPassword")}
            />
          </Field>
        </div>

        <div className="flex flex-wrap gap-3 text-xs">
          {checks.map((item) => (
            <span
              key={item.label}
              className={
                item.ok
                  ? "inline-flex items-center gap-1 font-medium text-primary"
                  : "inline-flex items-center gap-1 text-muted-foreground"
              }
            >
              <Check className="size-3.5" />
              {item.label}
            </span>
          ))}
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground select-none">
          <Checkbox
            checked={revokeOtherSessions}
            onCheckedChange={(v: boolean | "indeterminate") =>
              setRevokeOtherSessions(v === true)
            }
          />
          Sign out of other devices after changing password
        </label>

        <Button type="submit" className="w-full sm:w-auto" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="animate-spin" />
              Updating password…
            </>
          ) : (
            "Update password"
          )}
        </Button>
      </form>
    </Card>
  );
}
