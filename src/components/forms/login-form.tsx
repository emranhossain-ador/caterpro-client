"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { ArrowRight, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Field } from "@/components/shared/common";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/controls";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { signIn as authSignIn } from "@/lib/auth-client";
import { clearApiToken } from "@/lib/api/client";
import { HOME_FOR } from "@/lib/constants";
import type { Role } from "@/types";
import { GoogleButton, OrDivider, PasswordInput, fieldInvalid } from "./auth-field-helpers";

const REMEMBER_KEY = "caterpro-remember";

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type LoginValues = z.infer<typeof loginSchema>;

export function LoginForm({ next }: { next?: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [remember, setRemember] = useState(true);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem(REMEMBER_KEY);
      if (saved) {
        setValue("email", saved);
        setRemember(true);
      }
    } catch {
      /* storage unavailable */
    }
  }, [setValue]);

  const safeNext = (role: Role) =>
    next && next.startsWith("/") && !next.startsWith("//") ? next : HOME_FOR[role];

  const onSubmit = handleSubmit(async ({ email, password }) => {
    setError("");

    try {
      clearApiToken();
      const { data, error: authError } = await authSignIn.email({
        email,
        password,
        rememberMe: remember,
      });

      if (authError) {
        setError(authError.message || "Invalid email or password. Please try again.");
        return;
      }

      try {
        if (remember) localStorage.setItem(REMEMBER_KEY, email);
        else localStorage.removeItem(REMEMBER_KEY);
      } catch {
        /* ignore storage errors */
      }

      const rawRole = (data?.user as { role?: string } | undefined)?.role;
      const role: Role =
        rawRole === "admin" || rawRole === "manager" || rawRole === "customer"
          ? rawRole
          : "customer";

      toast.success("Welcome back!", {
        description: `Signed in as ${data?.user?.name || email}.`,
      });

      router.push(safeNext(role));
      router.refresh();
    } catch {
      setError("Could not connect to the server. Please try again.");
    }
  });

  return (
    <div className="animate-[rise_.3s_ease]">
      <div className="mb-6">
        <p className="eyebrow mb-1.5 flex items-center gap-1.5">
          <ShieldCheck className="size-3.5" />
          Member sign in
        </p>
        <h1 className="heading text-3xl sm:text-[2rem]">Welcome back</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Sign in to manage bookings, menus, and upcoming events.
        </p>
      </div>

      <GoogleButton label="Continue with Google" />
      <OrDivider />

      <form noValidate onSubmit={onSubmit} className="space-y-4">
        {error && (
          <p
            role="alert"
            className="rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
          >
            {error}
          </p>
        )}

        <Field label="Email address" htmlFor="login-email" error={errors.email?.message}>
          <Input
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            className="h-11"
            {...fieldInvalid("login-email", errors.email)}
            {...register("email")}
          />
        </Field>

        <Field label="Password" htmlFor="login-password" error={errors.password?.message}>
          <PasswordInput
            autoComplete="current-password"
            placeholder="Enter your password"
            className="h-11"
            {...fieldInvalid("login-password", errors.password)}
            {...register("password")}
          />
        </Field>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-sm">
          <label className="flex cursor-pointer items-center gap-2 text-muted-foreground select-none">
            <Checkbox
              checked={remember}
              onCheckedChange={(v: boolean | "indeterminate") => setRemember(v === true)}
            />
            Remember me
          </label>
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="link" className="h-auto p-0 text-sm">
                Forgot password?
              </Button>
            </DialogTrigger>
            <DialogContent
              title="Reset your password"
              description="Email password recovery is not configured yet. Please contact CaterPro support if you are locked out."
            >
              <p className="text-sm text-muted-foreground">
                Reach us at <span className="font-medium text-foreground">hello@caterpro.example</span> for help restoring access to your account.
              </p>
            </DialogContent>
          </Dialog>
        </div>

        <Button type="submit" size="lg" className="mt-1 h-11 w-full" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="animate-spin" />
              Signing in…
            </>
          ) : (
            <>
              Login to CaterPro
              <ArrowRight />
            </>
          )}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        New to CaterPro?{" "}
        <Link href="/register" className="font-semibold text-primary underline-offset-4 hover:underline">
          Create a customer account
        </Link>
      </p>
    </div>
  );
}
