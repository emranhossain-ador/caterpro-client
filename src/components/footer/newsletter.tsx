"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { delay } from "@/lib/mock-api";

const schema = z.object({ email: z.string().trim().email("Enter a valid email address") });

export function Newsletter({ id }: { id: string }) {
  const [done, setDone] = useState(false);
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { email: "" } });
  return (
    <form noValidate className="w-full max-w-md"
      onSubmit={handleSubmit(async () => { await delay(); reset(); setDone(true); toast.success("Subscribed (demo: no email is sent)"); })}>
      <div className="flex gap-2">
        <label htmlFor={id} className="sr-only">Email address</label>
        <Input id={id} type="email" placeholder="you@example.com" aria-invalid={!!errors.email} {...register("email")} />
        <Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Joining…" : "Subscribe"}</Button>
      </div>
      <p aria-live="polite" className={errors.email ? "mt-2 text-xs text-danger" : "mt-2 text-xs text-muted-foreground"}>
        {errors.email?.message ?? (done ? "Thanks, you are on the list." : "Seasonal menus and planning tips.")}
      </p>
    </form>
  );
}
