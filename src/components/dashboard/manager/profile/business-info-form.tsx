"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { Building2, Image as ImageIcon, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Field } from "@/components/shared/common";
import { SafeImage } from "@/components/shared/safe-image";
import { Button } from "@/components/ui/button";
import { Card, CardTitle, Skeleton } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import {
  ApiRequestError,
  createManagerProfile,
  getManagerProfileById,
  updateManagerProfile,
} from "@/lib/api";
import type { User } from "@/types";

const PROFILE_ID_STORAGE_PREFIX = "caterpro-manager-profile-";

function isUnsplashUrl(value: string): boolean {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return (
      parsed.protocol === "https:" &&
      (parsed.hostname === "images.unsplash.com" ||
        parsed.hostname === "plus.unsplash.com")
    );
  } catch {
    return false;
  }
}

const unsplashUrlSchema = z
  .string()
  .trim()
  .refine(isUnsplashUrl, "Enter a valid Unsplash image URL (https://images.unsplash.com/...)");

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
      (v) => v === "" || /^(\+?88)?01\d{3}-?\d{6}$/.test(v),
      "Enter a valid Bangladeshi mobile number",
    ),
  businessAddress: z.string().trim().min(5, "Enter the business address"),
  businessDescription: z.string().trim().min(10, "Write at least 10 characters"),
  businessImage: unsplashUrlSchema,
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
      businessImage: "",
    },
  });

  const coverPreview = useWatch({ control, name: "businessImage" }) ?? "";

  useEffect(() => {
    let active = true;

    async function loadExistingProfile() {
      let cachedId: string | null = null;
      try {
        cachedId = localStorage.getItem(`${PROFILE_ID_STORAGE_PREFIX}${user.id}`);
      } catch {
        cachedId = null;
      }

      if (!cachedId) {
        if (active) setLoading(false);
        return;
      }

      try {
        const profile = await getManagerProfileById(cachedId);
        if (!active) return;

        setProfileId(profile._id);
        reset({
          businessName: profile.businessName ?? "",
          businessEmail: profile.businessEmail ?? user.email ?? "",
          businessPhone: profile.businessPhone ?? user.phone ?? "",
          businessAddress: profile.businessAddress ?? user.address ?? "",
          businessDescription: profile.businessDescription ?? "",
          businessImage: profile.businessImages?.[0] ?? "",
        });
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiRequestError && err.status === 404) {
          try {
            localStorage.removeItem(`${PROFILE_ID_STORAGE_PREFIX}${user.id}`);
          } catch {
            /* ignore storage errors */
          }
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
      businessName: values.businessName,
      businessDescription: values.businessDescription,
      businessEmail: values.businessEmail || undefined,
      businessPhone: values.businessPhone || undefined,
      businessAddress: values.businessAddress,
      businessImages: values.businessImage ? [values.businessImage] : [],
    };

    try {
      const saved = profileId
        ? await updateManagerProfile(profileId, payload)
        : await createManagerProfile({ userId: user.id, ...payload });

      setProfileId(saved._id);
      try {
        localStorage.setItem(`${PROFILE_ID_STORAGE_PREFIX}${user.id}`, saved._id);
      } catch {
        /* ignore storage errors */
      }

      toast.success(
        profileId ? "Business profile updated!" : "Business profile created!",
        {
          description: `${saved.businessName} has been saved.`,
        },
      );
    } catch (err) {
      const message =
        err instanceof ApiRequestError
          ? err.message
          : "Unable to reach the server. Please try again.";
      setFormError(message);
      toast.error("Could not save business profile", { description: message });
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
            ? "Update your catering business details and Unsplash image URLs."
            : "Create your catering business profile with Unsplash image URLs."}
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
            label="Business email"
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
            label="Contact number"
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
            label="Business address"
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
            label="Description"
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
            label="Showcase image"
            htmlFor="business-image"
            error={errors.businessImage?.message}
            className="sm:col-span-2"
          >
            <Input
              id="business-image"
              type="url"
              placeholder="https://images.unsplash.com/photo-1504674900247-0877df9cc836"
              aria-invalid={!!errors.businessImage}
              {...register("businessImage")}
            />
          </Field>
        </div>


        {coverPreview && isUnsplashUrl(coverPreview) && (
          <div className="space-y-1.5">
            <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <ImageIcon className="size-3.5" />
              Showcase preview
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
