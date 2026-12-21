"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { ImageUrlField, isImageUrl, isPageLink } from "@/components/forms/image-url-field";
import { Field } from "@/components/shared/common";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/controls";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import {
  ApiRequestError,
  MENU_CATEGORY_OPTIONS,
  createMenuItem,
  updateMenuItem,
  type MenuItemRecord,
} from "@/lib/api";

const menuItemSchema = z.object({
  name: z.string().trim().min(2, "Enter the menu item name"),
  category: z.enum(["APPETIZER", "MAIN_COURSE", "DESSERT", "BEVERAGE"]),
  description: z.string().trim().max(300, "Keep description under 300 characters"),
  image: z
    .string()
    .trim()
    .refine(
      (value) => !value || !isPageLink(value),
      "That is a page link — paste the direct image address instead",
    )
    .refine(
      (value) => !value || isImageUrl(value),
      "Enter a valid image URL starting with https://",
    ),
  isAvailable: z.boolean(),
});

type MenuItemValues = z.infer<typeof menuItemSchema>;

interface MenuItemFormProps {
  /** ManagerProfile _id required by the API. */
  managerId: string;
  initial?: MenuItemRecord;
  onSuccess: (saved: MenuItemRecord) => void;
  onCancel?: () => void;
}

export function MenuItemForm({
  managerId,
  initial,
  onSuccess,
  onCancel,
}: MenuItemFormProps) {
  const [formError, setFormError] = useState("");
  const isEdit = !!initial;

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<MenuItemValues>({
    resolver: zodResolver(menuItemSchema),
    defaultValues: {
      name: initial?.name ?? "",
      category: initial?.category ?? "APPETIZER",
      description: initial?.description ?? "",
      image: initial?.image ?? "",
      isAvailable: initial?.isAvailable ?? true,
    },
  });

  const image = useWatch({ control, name: "image" }) ?? "";
  const isAvailable = useWatch({ control, name: "isAvailable" }) ?? true;

  const onSubmit = handleSubmit(async (values) => {
    setFormError("");

    const payload = {
      name: values.name,
      category: values.category,
      description: values.description || undefined,
      image: values.image || undefined,
      isAvailable: values.isAvailable,
    };

    try {
      const saved = isEdit
        ? await updateMenuItem(initial!._id, payload)
        : await createMenuItem({ manager: managerId, ...payload });

      toast.success(isEdit ? "Menu item updated!" : "Menu item created!", {
        description: saved.name,
      });
      onSuccess(saved);
    } catch (err) {
      const message =
        err instanceof ApiRequestError
          ? err.message
          : "Unable to reach the API. Please try again.";
      setFormError(message);
      toast.error(isEdit ? "Could not update menu item" : "Could not create menu item", {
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Item name" htmlFor="mi-name" error={errors.name?.message}>
          <Input
            id="mi-name"
            placeholder="Mutton Kacchi Biryani"
            aria-invalid={!!errors.name}
            {...register("name")}
          />
        </Field>

        <Field label="Category" htmlFor="mi-category" error={errors.category?.message}>
          <NativeSelect
            id="mi-category"
            aria-invalid={!!errors.category}
            {...register("category")}
          >
            {MENU_CATEGORY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </div>

      <Field
        label="Description (optional)"
        htmlFor="mi-description"
        error={errors.description?.message}
      >
        <Textarea
          id="mi-description"
          placeholder="Short description of ingredients or serving style..."
          aria-invalid={!!errors.description}
          {...register("description")}
        />
      </Field>

      <ImageUrlField
        label="Image URL (optional)"
        id="mi-image"
        value={image}
        error={errors.image?.message}
        onChange={(value) =>
          setValue("image", value, { shouldDirty: true, shouldValidate: true })
        }
      />

      <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border bg-cream/60 px-4 py-3 text-sm dark:bg-muted/40">
        <span>Available for packages</span>
        <Switch
          checked={isAvailable}
          aria-label="Available for packages"
          onCheckedChange={(checked) =>
            setValue("isAvailable", checked, { shouldDirty: true })
          }
        />
      </label>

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
            "Create menu item"
          )}
        </Button>
      </div>
    </form>
  );
}
