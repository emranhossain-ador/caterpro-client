"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { isImageUrl, isPageLink } from "@/components/forms/image-url-field";
import { MultiImageUrlField } from "@/components/forms/multi-image-url-field";
import { Field } from "@/components/shared/common";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Switch } from "@/components/ui/controls";
import {
  ApiRequestError,
  createCateringPackage,
  updateCateringPackage,
  type CateringPackage,
  type Category,
} from "@/lib/api";

/** Whole number (as text — the input stays a string until submit). */
const wholeNumber = (label: string, min: number) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .regex(/^\d+$/, `${label} must be a whole number`)
    .refine((value) => Number(value) >= min, `${label} must be ${min} or more`);

const packageSchema = z
  .object({
    name: z.string().trim().min(3, "Enter a package name"),
    categoryId: z.string().min(1, "Choose a category"),
    description: z.string().trim().max(400, "Keep the description under 400 characters"),
    images: z
      .array(z.string().trim())
      .refine(
        (items) => items.every((value) => !value || !isPageLink(value)),
        "One of the links is a page link — paste the direct image address instead",
      )
      .refine(
        (items) => items.every((value) => !value || isImageUrl(value)),
        "Each image URL must be a valid link starting with https://",
      ),
    pricePerPerson: z
      .string()
      .trim()
      .min(1, "Enter the price per person")
      .regex(/^\d+(\.\d{1,2})?$/, "Enter a valid price"),
    minimumGuests: wholeNumber("Minimum guests", 1),
    maximumGuests: wholeNumber("Maximum guests", 1),
    estimatedPreparationTime: wholeNumber("Preparation time", 0),
    features: z.string().trim().max(400, "Keep the features under 400 characters"),
    isFeatured: z.boolean(),
    status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
    availabilityStatus: z.enum(["AVAILABLE", "UNAVAILABLE"]),
  })
  .superRefine((values, ctx) => {
    if (Number(values.maximumGuests) < Number(values.minimumGuests)) {
      ctx.addIssue({
        code: "custom",
        path: ["maximumGuests"],
        message: "Maximum guests cannot be less than minimum guests",
      });
    }
  });

type PackageValues = z.infer<typeof packageSchema>;

interface PackageFormProps {
  categories: Category[];
  /** ManagerProfile _id — the `managerId` the API requires. */
  managerId: string;
  /** Present when editing an existing package. */
  initial?: CateringPackage;
  onSuccess: (saved: CateringPackage) => void;
  onCancel?: () => void;
}

export function PackageForm({ categories, managerId, initial, onSuccess, onCancel }: PackageFormProps) {
  const [formError, setFormError] = useState("");
  const isEdit = !!initial;

  const {
    register,
    handleSubmit,
    control,
    setError,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<PackageValues>({
    resolver: zodResolver(packageSchema),
    defaultValues: {
      name: initial?.name ?? "",
      categoryId: initial?.categoryId ?? "",
      description: initial?.description ?? "",
      images: initial?.images?.length ? initial.images : [""],
      pricePerPerson: initial ? String(initial.pricePerPerson) : "",
      minimumGuests: initial ? String(initial.minimumGuests) : "",
      maximumGuests: initial ? String(initial.maximumGuests) : "",
      estimatedPreparationTime: initial ? String(initial.estimatedPreparationTime) : "",
      features: initial?.features?.join(", ") ?? "",
      isFeatured: initial?.isFeatured ?? false,
      status: initial?.status ?? "DRAFT",
      availabilityStatus: initial?.availabilityStatus ?? "AVAILABLE",
    },
  });

  const images = useWatch({ control, name: "images" }) ?? [""];
  const isFeatured = useWatch({ control, name: "isFeatured" }) ?? false;
  const availabilityStatus = useWatch({ control, name: "availabilityStatus" }) ?? "AVAILABLE";

  const onSubmit = handleSubmit(async (values) => {
    setFormError("");

    const cleanedImages = Array.from(
      new Set(values.images.map((url) => url.trim()).filter(Boolean)),
    );

    const payload = {
      managerId,
      categoryId: values.categoryId,
      name: values.name,
      description: values.description,
      images: cleanedImages,
      pricePerPerson: Number(values.pricePerPerson),
      minimumGuests: Number(values.minimumGuests),
      maximumGuests: Number(values.maximumGuests),
      estimatedPreparationTime: Number(values.estimatedPreparationTime),
      features: values.features
        .split(",")
        .map((feature) => feature.trim())
        .filter(Boolean),
      isFeatured: values.isFeatured,
      status: values.status,
      availabilityStatus: values.availabilityStatus,
    };

    try {
      const saved = isEdit
        ? await updateCateringPackage(initial!._id, payload)
        : await createCateringPackage(payload);
      toast.success(isEdit ? "Package updated" : "Package created");
      onSuccess(saved);
    } catch (error) {
      const message =
        error instanceof ApiRequestError
          ? error.message
          : "Unable to reach the API. Please try again.";

      if (error instanceof ApiRequestError && error.status === 409) {
        setError("name", { message });
      } else {
        setFormError(message);
      }

      toast.error(isEdit ? "Could not update package" : "Could not create package", {
        description: message,
      });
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

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Package name" htmlFor="p-name" error={errors.name?.message}>
          <Input
            id="p-name"
            placeholder="Royal Wedding Feast"
            aria-invalid={!!errors.name}
            {...register("name")}
          />
        </Field>

        <Field label="Category" htmlFor="p-category" error={errors.categoryId?.message}>
          <NativeSelect id="p-category" aria-invalid={!!errors.categoryId} {...register("categoryId")}>
            <option value="">Choose a category</option>
            {categories.map((category) => (
              <option key={category._id} value={category._id}>
                {category.name}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </div>

      <Field label="Description" htmlFor="p-desc" error={errors.description?.message}>
        <Textarea
          id="p-desc"
          placeholder="What is included, who it suits, and how it is served."
          aria-invalid={!!errors.description}
          {...register("description")}
        />
      </Field>

      <MultiImageUrlField
        label="Package image URLs"
        values={images}
        error={errors.images?.message ?? errors.images?.root?.message}
        onChange={(next) =>
          setValue("images", next, { shouldDirty: true, shouldValidate: true })
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Price per person (৳)" htmlFor="p-price" error={errors.pricePerPerson?.message}>
          <Input
            id="p-price"
            type="number"
            inputMode="decimal"
            min={0}
            step="1"
            placeholder="1200"
            aria-invalid={!!errors.pricePerPerson}
            {...register("pricePerPerson")}
          />
        </Field>

        <Field label="Minimum guests" htmlFor="p-min" error={errors.minimumGuests?.message}>
          <Input
            id="p-min"
            type="number"
            inputMode="numeric"
            min={1}
            placeholder="20"
            aria-invalid={!!errors.minimumGuests}
            {...register("minimumGuests")}
          />
        </Field>

        <Field label="Maximum guests" htmlFor="p-max" error={errors.maximumGuests?.message}>
          <Input
            id="p-max"
            type="number"
            inputMode="numeric"
            min={1}
            placeholder="300"
            aria-invalid={!!errors.maximumGuests}
            {...register("maximumGuests")}
          />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Preparation time (hours)"
          htmlFor="p-prep"
          error={errors.estimatedPreparationTime?.message}
        >
          <Input
            id="p-prep"
            type="number"
            inputMode="numeric"
            min={0}
            placeholder="48"
            aria-invalid={!!errors.estimatedPreparationTime}
            {...register("estimatedPreparationTime")}
          />
        </Field>

        <Field label="Status" htmlFor="p-status" error={errors.status?.message}>
          <NativeSelect id="p-status" {...register("status")}>
            <option value="DRAFT">Draft</option>
            <option value="PUBLISHED">Published</option>
            <option value="ARCHIVED">Archived</option>
          </NativeSelect>
        </Field>
      </div>

      <Field label="Features" htmlFor="p-features" error={errors.features?.message}>
        <Input
          id="p-features"
          placeholder="Free delivery, Live cooking counter, Custom menu"
          aria-invalid={!!errors.features}
          {...register("features")}
        />
        {!errors.features && (
          <p className="text-xs text-muted-foreground">Separate each feature with a comma.</p>
        )}
      </Field>

      <div className="flex flex-wrap items-center gap-6 rounded-xl border bg-cream/60 px-4 py-3 dark:bg-muted/40">
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <Switch
            checked={isFeatured}
            aria-label="Featured package"
            onCheckedChange={(checked) => setValue("isFeatured", checked, { shouldDirty: true })}
          />
          Featured package
        </label>

        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <Switch
            checked={availabilityStatus === "AVAILABLE"}
            aria-label="Available for booking"
            onCheckedChange={(checked) =>
              setValue("availabilityStatus", checked ? "AVAILABLE" : "UNAVAILABLE", {
                shouldDirty: true,
              })
            }
          />
          {availabilityStatus === "AVAILABLE" ? "Available" : "Unavailable"}
        </label>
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
              {isEdit ? "Saving…" : "Creating…"}
            </>
          ) : isEdit ? (
            "Save changes"
          ) : (
            "Create package"
          )}
        </Button>
      </div>
    </form>
  );
}
