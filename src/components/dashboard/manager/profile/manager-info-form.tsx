"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Loader2, UserCog } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { AvatarUpload, uploadAvatarToImgBB } from "@/components/forms/avatar-upload";
import { Field } from "@/components/shared/common";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import { day, titleCase } from "@/lib/formatters";
import type { User } from "@/types";

const managerInfoSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name"),
  phoneNumber: z
    .string()
    .trim()
    .refine(
      (v) => v === "" || /^(\+?88)?01\d{3}-?\d{6}$/.test(v),
      "Enter a valid Bangladeshi mobile number",
    ),
  address: z.string().trim().max(200, "Keep address under 200 characters"),
});

type ManagerInfoValues = z.infer<typeof managerInfoSchema>;

interface ManagerInfoFormProps {
  user: User;
  title?: string;
}

export function ManagerInfoForm({
  user,
  title = "Manager information",
}: ManagerInfoFormProps) {
  const router = useRouter();
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [currentAvatar, setCurrentAvatar] = useState(user.avatar ?? "");
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [formError, setFormError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ManagerInfoValues>({
    resolver: zodResolver(managerInfoSchema),
    defaultValues: {
      name: user.name ?? "",
      phoneNumber: user.phone ?? "",
      address: user.address ?? "",
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError("");

    try {
      let nextImage: string | null = currentAvatar || null;

      if (avatarFile) {
        setUploadingAvatar(true);
        try {
          nextImage = await uploadAvatarToImgBB(avatarFile);
        } catch (err) {
          const message =
            err instanceof Error ? err.message : "Could not upload profile photo.";
          setFormError(message);
          toast.error("Avatar upload failed", { description: message });
          return;
        } finally {
          setUploadingAvatar(false);
        }
      }

      const { error } = await authClient.updateUser({
        name: values.name,
        image: nextImage,
        phoneNumber: values.phoneNumber || undefined,
        address: values.address || undefined,
      });

      if (error) {
        const message = error.message || "Could not update manager information.";
        setFormError(message);
        toast.error("Update failed", { description: message });
        return;
      }

      if (nextImage) setCurrentAvatar(nextImage);
      else setCurrentAvatar("");
      setAvatarFile(null);

      toast.success("Manager information updated!", {
        description: "Your profile changes have been saved.",
      });
      router.refresh();
    } catch {
      const message = "Unable to reach the authentication server. Please try again.";
      setFormError(message);
      toast.error("Update failed", { description: message });
    }
  });

  const busy = isSubmitting || uploadingAvatar;

  return (
    <Card className="w-full">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <CardTitle className="mb-1 flex items-center gap-2">
            <UserCog className="size-4.5 text-primary" />
            {title}
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            {user.email} · {titleCase(user.role)} · joined {day(user.joined)}
          </p>
        </div>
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

        <AvatarUpload
          file={avatarFile}
          currentUrl={currentAvatar}
          onChange={(file) => {
            setAvatarFile(file);
            setFormError("");
          }}
          onRemoveCurrent={() => setCurrentAvatar("")}
          uploading={uploadingAvatar}
          disabled={isSubmitting}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            label="Full name"
            htmlFor="manager-name"
            error={errors.name?.message}
            className="sm:col-span-2"
          >
            <Input
              id="manager-name"
              autoComplete="name"
              aria-invalid={!!errors.name}
              {...register("name")}
            />
          </Field>

          <Field
            label="Contact number"
            htmlFor="manager-phone"
            error={errors.phoneNumber?.message}
          >
            <Input
              id="manager-phone"
              type="tel"
              autoComplete="tel"
              placeholder="01712-345678"
              aria-invalid={!!errors.phoneNumber}
              {...register("phoneNumber")}
            />
          </Field>

          <Field
            label="Address"
            htmlFor="manager-address"
            error={errors.address?.message}
          >
            <Input
              id="manager-address"
              autoComplete="street-address"
              placeholder="Dhaka"
              aria-invalid={!!errors.address}
              {...register("address")}
            />
          </Field>
        </div>

        <Button type="submit" className="w-full sm:w-auto" disabled={busy}>
          {uploadingAvatar ? (
            <>
              <Loader2 className="animate-spin" />
              Uploading photo…
            </>
          ) : isSubmitting ? (
            <>
              <Loader2 className="animate-spin" />
              Saving changes…
            </>
          ) : (
            "Save manager info"
          )}
        </Button>
      </form>
    </Card>
  );
}
