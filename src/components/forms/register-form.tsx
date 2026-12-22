"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { ArrowRight, Check, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Field } from "@/components/shared/common";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/controls";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { signUp } from "@/lib/auth-client";
import { clearApiToken } from "@/lib/api/client";
import { HOME_FOR } from "@/lib/constants";
import { GoogleButton, OrDivider, PasswordInput, fieldInvalid } from "./auth-field-helpers";
import { AvatarUpload, uploadAvatarToImgBB } from "./avatar-upload";

const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Enter your full name"),
    email: z.string().trim().email("Enter a valid email address"),
    phoneNumber: z
      .string()
      .trim()
      .refine(
        (v) => v === "" || /^(\+?88)?01\d{3}-?\d{6}$/.test(v),
        "Enter a valid phone number (e.g. 01712-345678)",
      ),
    address: z.string().trim().max(200, "Keep address under 200 characters"),
    password: z
      .string()
      .min(6, "At least 6 characters")
      .max(15, "At most 15 characters")
      .regex(/\d/, "Include at least one number"),
    confirm: z.string().min(1, "Confirm your password"),
  })
  .refine((v) => v.password === v.confirm, {
    path: ["confirm"],
    message: "Passwords do not match",
  });

type RegisterValues = z.infer<typeof registerSchema>;

export function RegisterForm() {
  const router = useRouter();
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [terms, setTerms] = useState(false);
  const [termsError, setTermsError] = useState("");
  const [formError, setFormError] = useState("");

  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      phoneNumber: "",
      address: "",
      password: "",
      confirm: "",
    },
  });

  const passwordValue = useWatch({ control, name: "password" }) ?? "";
  const checks = [
    { label: "6–15 chars", ok: passwordValue.length >= 6 && passwordValue.length <= 15 },
    { label: "Contains a number", ok: /\d/.test(passwordValue) },
  ];

  const onSubmit = handleSubmit(async (values) => {
    setFormError("");
    if (!terms) {
      setTermsError("Please accept the Terms and Conditions to continue.");
      return;
    }

    try {
      let avatarUrl: string | undefined;

      if (avatarFile) {
        setUploadingAvatar(true);
        try {
          avatarUrl = await uploadAvatarToImgBB(avatarFile);
        } catch (err) {
          const message =
            err instanceof Error ? err.message : "Could not upload profile photo.";
          setFormError(message);
          toast.error("Avatar upload failed", { description: message });
          return;
        } finally {
          setUploadingAvatar(false);
        }
      }

      // Role is enforced server-side as "customer" in Better Auth config (input: false).
      clearApiToken();
      const { error: authError } = await signUp.email({
        name: values.name,
        email: values.email,
        password: values.password,
        image: avatarUrl,
        phoneNumber: values.phoneNumber || undefined,
        address: values.address || undefined,
      });

      if (authError) {
        const message = authError.message || "Could not create your account.";
        if (/exist|duplicate|already/i.test(message)) {
          setError("email", { message: "An account with this email already exists." });
        } else {
          setFormError(message);
        }
        toast.error("Registration failed", { description: message });
        return;
      }

      toast.success("Account created successfully!", {
        description: `Welcome to CaterPro, ${values.name.split(" ")[0]}! Your customer account is ready.`,
        duration: 5000,
      });

      router.push(HOME_FOR.customer);
      router.refresh();
    } catch {
      const message = "Unable to complete registration. Please try again.";
      setFormError(message);
      toast.error("Registration failed", { description: message });
    }
  });

  const busy = isSubmitting || uploadingAvatar;

  return (
    <div className="animate-[rise_.3s_ease]">
      <div className="mb-5">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <span className="eyebrow inline-flex items-center gap-1.5">
            <Sparkles className="size-3.5" />
            New member
          </span>
          <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
            Customer account
          </span>
        </div>
        <h1 className="heading text-3xl sm:text-[2rem]">Create your account</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Discover curated menus and book unforgettable catering events.
        </p>
      </div>

      <GoogleButton label="Sign up with Google" />
      <OrDivider label="or register with email" />

      <form noValidate onSubmit={onSubmit} className="space-y-4">
        {formError && (
          <p
            role="alert"
            className="rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
          >
            {formError}
          </p>
        )}

        <AvatarUpload
          file={avatarFile}
          onChange={(file) => {
            setAvatarFile(file);
            setFormError("");
          }}
          uploading={uploadingAvatar}
          disabled={isSubmitting}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            label="Full name"
            htmlFor="reg-name"
            error={errors.name?.message}
            className="sm:col-span-2"
          >
            <Input
              type="text"
              autoComplete="name"
              placeholder="Amina Rahman"
              className="h-11"
              {...fieldInvalid("reg-name", errors.name)}
              {...register("name")}
            />
          </Field>

          <Field
            label="Email address"
            htmlFor="reg-email"
            error={errors.email?.message}
            className="sm:col-span-2"
          >
            <Input
              type="email"
              autoComplete="email"
              placeholder="amina@example.com"
              className="h-11"
              {...fieldInvalid("reg-email", errors.email)}
              {...register("email")}
            />
          </Field>

          <Field
            label="Phone (optional)"
            htmlFor="reg-phone"
            error={errors.phoneNumber?.message}
          >
            <Input
              type="tel"
              autoComplete="tel"
              placeholder="01712-345678"
              className="h-11"
              {...fieldInvalid("reg-phone", errors.phoneNumber)}
              {...register("phoneNumber")}
            />
          </Field>

          <Field
            label="Address (optional)"
            htmlFor="reg-address"
            error={errors.address?.message}
          >
            <Input
              type="text"
              autoComplete="street-address"
              placeholder="Gulshan 1, Dhaka"
              className="h-11"
              {...fieldInvalid("reg-address", errors.address)}
              {...register("address")}
            />
          </Field>

          <Field
            label="Password"
            htmlFor="reg-password"
            error={errors.password?.message}
          >
            <PasswordInput
              autoComplete="new-password"
              placeholder="6–15 chars"
              className="h-11"
              {...fieldInvalid("reg-password", errors.password)}
              {...register("password")}
            />
          </Field>

          <Field
            label="Confirm password"
            htmlFor="reg-confirm"
            error={errors.confirm?.message}
          >
            <PasswordInput
              autoComplete="new-password"
              placeholder="Repeat password"
              className="h-11"
              {...fieldInvalid("reg-confirm", errors.confirm)}
              {...register("confirm")}
            />
          </Field>
        </div>

        <div className="flex flex-wrap gap-3 text-xs">
          {checks.map((item) => (
            <span
              key={item.label}
              className={
                item.ok
                  ? "inline-flex items-center gap-1 font-medium text-primary"
                  : "inline-flex items-center gap-1 text-muted-foreground"
              }
            >
              <Check className="size-3.5" />
              {item.label}
            </span>
          ))}
        </div>

        <div className="space-y-1.5 pt-0.5">
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <Checkbox
              id="reg-terms"
              checked={terms}
              onCheckedChange={(v: boolean | "indeterminate") => {
                setTerms(v === true);
                setTermsError("");
              }}
            />
            <label htmlFor="reg-terms" className="cursor-pointer select-none">
              I accept the
            </label>
            <Dialog>
              <DialogTrigger asChild>
                <Button type="button" variant="link" className="h-auto p-0 text-sm">
                  Terms and Conditions
                </Button>
              </DialogTrigger>
              <DialogContent
                title="Terms and Conditions"
                description="Key terms for CaterPro customer accounts."
              >
                <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
                  <li>Package prices are fixed per person with no hidden fees.</li>
                  <li>Payment is due only after your event is completed.</li>
                  <li>Pending booking requests can be cancelled at any time.</li>
                  <li>New registrations receive a Customer role; caterers are authorised by an admin.</li>
                </ul>
              </DialogContent>
            </Dialog>
          </div>
          {termsError && (
            <p role="alert" className="text-xs text-danger">
              {termsError}
            </p>
          )}
        </div>

        <Button type="submit" size="lg" className="h-11 w-full" disabled={busy}>
          {uploadingAvatar ? (
            <>
              <Loader2 className="animate-spin" />
              Uploading avatar…
            </>
          ) : isSubmitting ? (
            <>
              <Loader2 className="animate-spin" />
              Creating account…
            </>
          ) : (
            <>
              Create customer account
              <ArrowRight />
            </>
          )}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-primary underline-offset-4 hover:underline">
          Login here
        </Link>
      </p>
    </div>
  );
}
