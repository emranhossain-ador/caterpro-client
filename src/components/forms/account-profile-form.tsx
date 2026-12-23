"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Loader2, UserRound } from "lucide-react";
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

const accountInfoSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(100, "Name must be 100 characters or fewer"),
  phoneNumber: z
    .string()
    .trim()
    .refine((value) => value === "" || /^(\+?88)?01\d{3}-?\d{6}$/.test(value), "Enter a valid Bangladeshi mobile number"),
  address: z.string().trim().max(200, "Address must be 200 characters or fewer"),
});

type AccountInfoValues = z.infer<typeof accountInfoSchema>;

export function AccountProfileForm({ user, title = "Personal information" }: { user: User; title?: string }) {
  const router = useRouter();
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [currentAvatar, setCurrentAvatar] = useState(user.avatar ?? "");
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [formError, setFormError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AccountInfoValues>({
    resolver: zodResolver(accountInfoSchema),
    defaultValues: {
      name: user.name ?? "",
      phoneNumber: user.phone ?? "",
      address: user.address ?? "",
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError("");
    try {
      let image: string | null = currentAvatar || null;
      if (avatarFile) {
        setUploadingAvatar(true);
        try {
          image = await uploadAvatarToImgBB(avatarFile);
        } catch (error) {
          const message = error instanceof Error ? error.message : "Could not upload profile photo.";
          setFormError(message);
          toast.error("Photo upload failed", { description: message });
          return;
        } finally {
          setUploadingAvatar(false);
        }
      }

      const { error } = await authClient.updateUser({
        name: values.name,
        image,
        phoneNumber: values.phoneNumber || undefined,
        address: values.address || undefined,
      });
      if (error) {
        const message = error.message || "Could not update your profile.";
        setFormError(message);
        toast.error("Profile update failed", { description: message });
        return;
      }

      setCurrentAvatar(image ?? "");
      setAvatarFile(null);
      toast.success("Profile updated", { description: "Your account information has been saved." });
      router.refresh();
    } catch {
      const message = "Unable to reach the authentication server. Please try again.";
      setFormError(message);
      toast.error("Profile update failed", { description: message });
    }
  });

  const busy = isSubmitting || uploadingAvatar;
  return (
    <Card className="w-full">
      <div className="mb-4">
        <CardTitle className="mb-1 flex items-center gap-2">
          <UserRound className="size-4.5 text-primary" />
          {title}
        </CardTitle>
        <p className="text-sm text-muted-foreground">{user.email} · {titleCase(user.role)} · joined {day(user.joined)}</p>
      </div>

      <form noValidate className="space-y-4" onSubmit={onSubmit}>
        {formError && <p role="alert" className="rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">{formError}</p>}
        <AvatarUpload
          file={avatarFile}
          currentUrl={currentAvatar}
          onChange={(file) => { setAvatarFile(file); setFormError(""); }}
          onRemoveCurrent={() => { setCurrentAvatar(""); setAvatarFile(null); }}
          uploading={uploadingAvatar}
          disabled={busy}
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Full name" htmlFor="account-name" error={errors.name?.message} className="sm:col-span-2">
            <Input id="account-name" autoComplete="name" aria-invalid={!!errors.name} {...register("name")} />
          </Field>
          <Field label="Contact number" htmlFor="account-phone" error={errors.phoneNumber?.message}>
            <Input id="account-phone" type="tel" autoComplete="tel" placeholder="01712-345678" aria-invalid={!!errors.phoneNumber} {...register("phoneNumber")} />
          </Field>
          <Field label="Address" htmlFor="account-address" error={errors.address?.message}>
            <Input id="account-address" autoComplete="street-address" placeholder="Dhaka" aria-invalid={!!errors.address} {...register("address")} />
          </Field>
        </div>
        <Button type="submit" className="w-full sm:w-auto" disabled={busy}>
          {busy ? <><Loader2 className="animate-spin" /> Saving profile…</> : "Save profile"}
        </Button>
      </form>
    </Card>
  );
}
