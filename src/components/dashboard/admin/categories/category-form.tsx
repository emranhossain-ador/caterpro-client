"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { Loader2 } from "lucide-react";
import { toast } from "react-toastify";
import { z } from "zod";
import { ImageUrlField, isImageUrl, isPageLink } from "@/components/forms/image-url-field";
import { Field } from "@/components/shared/common";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { ApiRequestError, createCategory, updateCategory, type Category } from "@/lib/api";

const categorySchema = z.object({
  name: z.string().trim().min(3, "Enter a category name"),
  description: z.string().trim().max(400, "Keep the description under 400 characters"),
  image: z
    .string()
    .trim()
    .refine((value) => !value || !isPageLink(value), "That is a page link — paste the direct image address instead")
    .refine((value) => !value || isImageUrl(value), "Enter a valid image URL starting with https://"),
});

type CategoryValues = z.infer<typeof categorySchema>;

interface CategoryFormProps {
  /** When present the form edits this category instead of creating a new one. */
  category?: Category;
  onSuccess: (category: Category) => void;
  onCancel?: () => void;
}

export function CategoryForm({ category, onSuccess, onCancel }: CategoryFormProps) {
  const [formError, setFormError] = useState("");
  const isEdit = !!category;

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<CategoryValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: category?.name ?? "",
      description: category?.description ?? "",
      image: category?.image ?? "",
    },
  });

  const image = useWatch({ control, name: "image" }) ?? "";

  const onSubmit = handleSubmit(async (values) => {
    setFormError("");

    try {
      const saved = isEdit
        ? await updateCategory(category!._id, {
            name: values.name,
            description: values.description,
            image: values.image,
          })
        : await createCategory({
            name: values.name,
            description: values.description || undefined,
            image: values.image || undefined,
          });
      toast.success(isEdit ? "Category updated" : "Category created");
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

      toast.error(isEdit ? "Could not update category" : "Could not create category");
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

      <Field label="Category name" htmlFor="c-name" error={errors.name?.message}>
        <Input
          id="c-name"
          placeholder="Wedding Catering"
          aria-invalid={!!errors.name}
          {...register("name")}
        />
      </Field>

      <Field label="Description" htmlFor="c-desc" error={errors.description?.message}>
        <Textarea
          id="c-desc"
          placeholder="Menus and service for this event type."
          aria-invalid={!!errors.description}
          {...register("description")}
        />
      </Field>

      <ImageUrlField
        label="Image URL"
        id="c-image"
        value={image}
        error={errors.image?.message}
        onChange={(value) => setValue("image", value, { shouldDirty: true })}
      />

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
            "Create category"
          )}
        </Button>
      </div>
    </form>
  );
}
