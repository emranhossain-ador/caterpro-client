"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";
import { z } from "zod";
import { Field } from "@/components/shared/common";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { delay } from "@/lib/mock-api";

const schema = z.object({
  name: z.string().trim().min(2, "Enter your name"),
  email: z.string().trim().email("Enter a valid email"),
  subject: z.enum(["general", "booking", "partner"]),
  message: z.string().trim().min(10, "Write at least 10 characters").max(1000, "Keep it under 1000 characters"),
});
type Values = z.infer<typeof schema>;

export function ContactForm({ subject }: { subject?: string }) {
  const [sent, setSent] = useState(false);
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", subject: subject === "partner" ? "partner" : "general", message: "" },
  });
  const props = (k: keyof Values) => ({ id: k, "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? `${k}-error` : undefined, ...register(k) });
  return (
    <form noValidate className="space-y-4" onSubmit={handleSubmit(async () => { await delay(); reset(); setSent(true); toast.success("Message recorded (demo: nothing is emailed)"); })}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Name" htmlFor="name" error={errors.name?.message}><Input {...props("name")} /></Field>
        <Field label="Email" htmlFor="email" error={errors.email?.message}><Input type="email" {...props("email")} /></Field>
      </div>
      <Field label="Subject" htmlFor="subject"><NativeSelect {...props("subject")}><option value="general">General question</option><option value="booking">Help with a booking</option><option value="partner">Become a catering partner</option></NativeSelect></Field>
      <Field label="Message" htmlFor="message" error={errors.message?.message}><Textarea rows={6} {...props("message")} /></Field>
      <Button type="submit" size="lg" disabled={isSubmitting}>{isSubmitting ? "Sending…" : "Send message"}</Button>
      {sent && <p role="status" className="text-sm text-primary">Thank you. This demo keeps no copy and sends no email.</p>}
    </form>
  );
}
