"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { ImageUpload } from "@/components/forms/image-upload";
import { Field } from "@/components/shared/common";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { useStore } from "@/hooks/use-store";
import type { Business } from "@/types";

const businessSchema = z.object({
  name: z.string().trim().min(2, "Enter the business name"),
  description: z.string().trim().min(10, "Write at least 10 characters"),
  phone: z
    .string()
    .regex(/^(\+?88)?01\d{3}-?\d{6}$/, "Enter a Bangladeshi mobile number"),
  address: z.string().trim().min(5, "Enter the address"),
});

type BusinessFormValues = z.infer<typeof businessSchema>;

interface BusinessInfoFormProps {
  business: Business;
}

export function BusinessInfoForm({ business }: BusinessInfoFormProps) {
  const { saveBusiness } = useStore();
  const [image, setImage] = useState(business.image ?? "");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<BusinessFormValues>({
    resolver: zodResolver(businessSchema),
    defaultValues: {
      name: business.name ?? "",
      description: business.description ?? "",
      phone: business.phone ?? "",
      address: business.address ?? "",
    },
  });

  const onSubmit = handleSubmit((values) => {
    saveBusiness({ ...business, ...values, image });
    toast.success("Business profile saved");
  });

  return (
    <Card className="w-full">
      <CardTitle>Business information</CardTitle>
      <p className="mb-4 text-sm text-muted-foreground">
        Public details displayed to customers on your catering package pages.
      </p>
      <form noValidate className="space-y-4" onSubmit={onSubmit}>
        <ImageUpload label="Business image" value={image} onChange={setImage} />
        <Field label="Business name" htmlFor="business-name" error={errors.name?.message}>
          <Input
            id="business-name"
            aria-invalid={!!errors.name}
            {...register("name")}
          />
        </Field>
        <Field
          label="Description"
          htmlFor="business-description"
          error={errors.description?.message}
        >
          <Textarea
            id="business-description"
            aria-invalid={!!errors.description}
            {...register("description")}
          />
        </Field>
        <Field label="Contact number" htmlFor="business-phone" error={errors.phone?.message}>
          <Input
            id="business-phone"
            type="tel"
            aria-invalid={!!errors.phone}
            {...register("phone")}
          />
        </Field>
        <Field label="Address" htmlFor="business-address" error={errors.address?.message}>
          <Input
            id="business-address"
            aria-invalid={!!errors.address}
            {...register("address")}
          />
        </Field>
        <Button type="submit" disabled={isSubmitting}>
          Save business
        </Button>
      </form>
    </Card>
  );
}
