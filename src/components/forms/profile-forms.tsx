"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";
import { z } from "zod";
import { Field } from "@/components/shared/common";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { useStore } from "@/hooks/use-store";
import { day, titleCase } from "@/lib/formatters";
import type { Business, User } from "@/types";
import { ImageUpload } from "./image-upload";

const phone = z.string().regex(/^(\+?88)?01\d{3}-?\d{6}$/, "Enter a Bangladeshi mobile number");
const userSchema = z.object({ name: z.string().trim().min(2, "Enter your name"), phone, address: z.string().trim().max(200) });

export function ProfileForm({ user, title = "Personal information" }: { user: User; title?: string }) {
  const { saveUser } = useStore();
  const [avatar, setAvatar] = useState(user.avatar);
  const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof userSchema>>({
    resolver: zodResolver(userSchema), defaultValues: { name: user.name, phone: user.phone, address: user.address ?? "" },
  });
  return (
    <Card className="max-w-2xl">
      <CardTitle>{title}</CardTitle>
      <p className="mb-4 text-sm text-muted-foreground">{user.email} · {titleCase(user.role)} · joined {day(user.joined)}</p>
      <form noValidate className="space-y-4" onSubmit={handleSubmit((v) => { saveUser({ ...user, ...v, avatar }); toast.success("Profile saved"); })}>
        <ImageUpload label="Profile image" value={avatar as string} onChange={setAvatar} />
        <Field label="Name" htmlFor="name" error={errors.name?.message}><Input id="name" aria-invalid={!!errors.name} {...register("name")} /></Field>
        <Field label="Contact number" htmlFor="phone" error={errors.phone?.message}><Input id="phone" type="tel" aria-invalid={!!errors.phone} {...register("phone")} /></Field>
        <Field label="Address" htmlFor="address" error={errors.address?.message}><Input id="address" {...register("address")} /></Field>
        <Button type="submit">Save changes</Button>
      </form>
    </Card>
  );
}

const businessSchema = z.object({
  name: z.string().trim().min(2, "Enter the business name"),
  description: z.string().trim().min(10, "Write at least 10 characters"),
  phone,
  address: z.string().trim().min(5, "Enter the address"),
});

export function BusinessForm({ business }: { business: Business }) {
  const { saveBusiness } = useStore();
  const [image, setImage] = useState(business.image);
  const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof businessSchema>>({
    resolver: zodResolver(businessSchema), defaultValues: { name: business.name, description: business.description, phone: business.phone, address: business.address },
  });
  return (
    <Card className="max-w-2xl">
      <CardTitle>Business information</CardTitle>
      <form noValidate className="space-y-4" onSubmit={handleSubmit((v) => { saveBusiness({ ...business, ...v, image }); toast.success("Business profile saved"); })}>
        <ImageUpload label="Business image" value={image} onChange={setImage} />
        <Field label="Business name" htmlFor="bname" error={errors.name?.message}><Input id="bname" aria-invalid={!!errors.name} {...register("name")} /></Field>
        <Field label="Description" htmlFor="bdesc" error={errors.description?.message}><Textarea id="bdesc" aria-invalid={!!errors.description} {...register("description")} /></Field>
        <Field label="Contact number" htmlFor="bphone" error={errors.phone?.message}><Input id="bphone" type="tel" aria-invalid={!!errors.phone} {...register("phone")} /></Field>
        <Field label="Address" htmlFor="baddress" error={errors.address?.message}><Input id="baddress" aria-invalid={!!errors.address} {...register("address")} /></Field>
        <Button type="submit">Save business</Button>
      </form>
    </Card>
  );
}
