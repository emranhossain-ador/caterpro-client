"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { Building2, Image as ImageIcon, Loader2 } from "lucide-react";
import { toast } from "react-toastify";
import { z } from "zod";
import { Field } from "@/components/shared/common";
import { SafeImage } from "@/components/shared/safe-image";
import { Button } from "@/components/ui/button";
import { Card, CardTitle, Skeleton } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import {
  ApiRequestError,
  createManagerProfile,
  getManagerProfileByUserId,
  type ManagerProfile,
  updateManagerProfile,
} from "@/lib/api";
import type { User } from "@/types";

function isHttpsUrl(value: string): boolean {
  if (!value) return true;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

const httpsUrlSchema = z
  .string()
  .trim()
  .refine(isHttpsUrl, "Enter a valid HTTPS image URL");

const businessSchema = z.object({
  businessName: z.string().trim().min(2, "Enter the business name"),
  businessEmail: z
    .string()
    .trim()
    .refine(
      (v) => v === "" || z.string().email().safeParse(v).success,
      "Enter a valid business email",
    ),
  businessPhone: z
    .string()
    .trim()
    .refine(
      (v) => v === "" || /^\+?[\d\s().-]{7,20}$/.test(v),
      "Enter a valid phone number",
    ),
  businessAddress: z.string().trim(),
  businessDescription: z.string().trim(),
  businessLogo: httpsUrlSchema,
});

type BusinessFormValues = z.infer<typeof businessSchema>;

interface BusinessInfoFormProps {
  user: User;
}

export function BusinessInfoForm({ user }: BusinessInfoFormProps) {
  const [profileId, setProfileId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [formError, setFormError] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<BusinessFormValues>({
    resolver: zodResolver(businessSchema),
    defaultValues: {
      businessName: "",
      businessEmail: user.email ?? "",
      businessPhone: user.phone ?? "",
      businessAddress: user.address ?? "",
      businessDescription: "",
      businessLogo: "",
    },
  });

  const coverPreview = useWatch({ control, name: "businessLogo" }) ?? "";

  useEffect(() => {
    let active = true;

    async function loadExistingProfile() {
      try {
        const profile = await getManagerProfileByUserId(user.id);
        if (!active) return;

        setProfileId(profile._id);
        reset({
          businessName: profile.businessName ?? "",
          businessEmail: profile.businessEmail ?? user.email ?? "",
          businessPhone: profile.businessPhone ?? user.phone ?? "",
          businessAddress: profile.businessAddress ?? user.address ?? "",
          businessDescription: profile.businessDescription ?? "",
          businessLogo: profile.businessLogo ?? "",
        });
      } catch (err) {
        if (!active) return;
        if (!(err instanceof ApiRequestError && err.status === 404)) {
          setFormError(
            err instanceof ApiRequestError
              ? err.message
              : "Could not load your business profile. Please try again.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadExistingProfile();
    return () => {
      active = false;
    };
  }, [reset, user.address, user.email, user.id, user.phone]);

  const onSubmit = handleSubmit(async (values) => {
    setFormError("");

    const payload = {
      businessName: values.businessName.trim(),
      businessDescription: values.businessDescription.trim() || undefined,
      businessEmail: values.businessEmail.trim() || undefined,
      businessPhone: values.businessPhone.trim() || undefined,
      businessAddress: values.businessAddress.trim() || undefined,
      businessLogo: values.businessLogo.trim() || undefined,
    };

    try {
      let saved: ManagerProfile;
      if (profileId) {
        saved = await updateManagerProfile(profileId, payload);
      } else {
        try {
          saved = await createManagerProfile(payload);
        } catch (err) {
          if (!(err instanceof ApiRequestError && err.status === 409)) throw err;
          const existing = await getManagerProfileByUserId(user.id);
          saved = await updateManagerProfile(existing._id, payload);
        }
      }

      setProfileId(saved._id);
      toast.success(profileId ? "Business profile updated!" : "Business profile created!");
    } catch (err) {
      const message =
        err instanceof ApiRequestError
          ? err.message
          : "Unable to reach the server. Please try again.";
      setFormError(message);
      toast.error(message);
    }
  });

  if (loading) {
    return (
      <Card className="w-full space-y-4" aria-busy="true">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-24 w-full" />
      </Card>
    );
  }

  return (
    <Card className="w-full">
      <div className="mb-4">
        <CardTitle className="mb-1 flex items-center gap-2">
          <Building2 className="size-4.5 text-primary" />
          Business information
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          {profileId
            ? "Update your catering business details and business logo URL."
            : "Create your catering business profile and add a business logo URL."}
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

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            label="Business name"
            htmlFor="business-name"
            error={errors.businessName?.message}
            className="sm:col-span-2"
          >
            <Input
              id="business-name"
              placeholder="Royal Feast Catering"
              aria-invalid={!!errors.businessName}
              {...register("businessName")}
            />
          </Field>

          <Field
            label="Business email (optional)"
            htmlFor="business-email"
            error={errors.businessEmail?.message}
          >
            <Input
              id="business-email"
              type="email"
              placeholder="hello@catering.com"
              aria-invalid={!!errors.businessEmail}
              {...register("businessEmail")}
            />
          </Field>

          <Field
            label="Contact number (optional)"
            htmlFor="business-phone"
            error={errors.businessPhone?.message}
          >
            <Input
              id="business-phone"
              type="tel"
              placeholder="01712-345678"
              aria-invalid={!!errors.businessPhone}
              {...register("businessPhone")}
            />
          </Field>

          <Field
            label="Business address (optional)"
            htmlFor="business-address"
            error={errors.businessAddress?.message}
            className="sm:col-span-2"
          >
            <Input
              id="business-address"
              placeholder="House 12, Road 27, Banani, Dhaka"
              aria-invalid={!!errors.businessAddress}
              {...register("businessAddress")}
            />
          </Field>

          <Field
            label="Description (optional)"
            htmlFor="business-description"
            error={errors.businessDescription?.message}
            className="sm:col-span-2"
          >
            <Textarea
              id="business-description"
              placeholder="Describe your catering specialties, capacity, and service areas..."
              aria-invalid={!!errors.businessDescription}
              {...register("businessDescription")}
            />
          </Field>

          <Field
            label="Business logo URL (optional)"
            htmlFor="business-image"
            error={errors.businessLogo?.message}
            className="sm:col-span-2"
          >
            <Input
              id="business-image"
              type="url"
              placeholder="https://images.unsplash.com/photo-1504674900247-0877df9cc836"
              aria-invalid={!!errors.businessLogo}
              {...register("businessLogo")}
            />
          </Field>
        </div>


        {coverPreview && isHttpsUrl(coverPreview) && (
          <div className="space-y-1.5">
            <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <ImageIcon className="size-3.5" />
              Business logo preview
            </p>
            <div className="relative aspect-video overflow-hidden rounded-xl border bg-muted">
              <SafeImage
                src={coverPreview}
                alt="Business showcase preview"
                sizes="320px"
              />
            </div>
          </div>
        )}

        <Button type="submit" className="w-full sm:w-auto" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="animate-spin" />
              {profileId ? "Updating business…" : "Creating business…"}
            </>
          ) : profileId ? (
            "Update business"
          ) : (
            "Create business"
          )}
        </Button>
      </form>
    </Card>
  );
}
