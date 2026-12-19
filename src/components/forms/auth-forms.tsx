"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Field } from "@/components/shared/common";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/controls";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useStore } from "@/hooks/use-store";
import { HOME_FOR } from "@/lib/constants";
import { delay } from "@/lib/mock-api";
import { findAccount, newCustomer } from "@/services/user.service";
import type { Role, User } from "@/types";
import { ImageUpload } from "./image-upload";

const REMEMBER = "caterpro-remember";

function PasswordInput(props: React.ComponentProps<"input">) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={show ? "text" : "password"} className="pr-11" />
      <button type="button" className="absolute top-1 right-1 grid size-8 place-items-center rounded-full" aria-label={show ? "Hide password" : "Show password"} aria-pressed={show} onClick={() => setShow(!show)}>
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

const invalid = (id: string, error?: { message?: string }) => ({ id, "aria-invalid": !!error, "aria-describedby": error ? `${id}-error` : undefined });

function GoogleButton({ label }: { label: string }) {
  return (
    <Button variant="outline" className="w-full" onClick={() => toast.info("Google sign-in needs the BetterAuth backend. Use a demo account for now.")}>
      <span aria-hidden className="font-bold">G</span> {label}
    </Button>
  );
}

const loginSchema = z.object({ email: z.string().trim().email("Enter a valid email"), password: z.string().min(6, "At least 6 characters") });

export function LoginForm({ next }: { next?: string }) {
  const { users, signIn, ready } = useStore();
  const router = useRouter();
  const [error, setError] = useState("");
  const [remember, setRemember] = useState(false);
  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "" },
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem(REMEMBER);
      if (saved) { setValue("email", saved); setRemember(true); }
    } catch { /* storage unavailable */ }
  }, [setValue]);

  function enter(user: User) {
    if (!user.active) return setError("This account is deactivated. Contact an administrator.");
    signIn(user.id);
    toast.success(`Welcome, ${user.name}`);
    // Only follow same-site paths.
    router.push(next?.startsWith("/") && !next.startsWith("//") ? next : HOME_FOR[user.role]);
  }
  const submit = handleSubmit(async ({ email }) => {
    setError("");
    await delay();
    const user = findAccount(users, email);
    if (!user) return setError("No demo account uses that email. Register, or use a demo login below.");
    try { if (remember) localStorage.setItem(REMEMBER, email); else localStorage.removeItem(REMEMBER); } catch { /* ignore */ }
    enter(user);
  });
  const demo = (role: Role) => { const u = users.find((x) => x.role === role && x.active); if (u) enter(u); else setError(`No active ${role} account. Reset the demo data.`); };

  return (
    <>
      <h1 className="heading text-3xl">Welcome back</h1>
      <p className="mt-2 mb-6 text-sm text-muted-foreground">Demo sign-in: not secure, any password of 6+ characters works.</p>
      <form noValidate onSubmit={submit} className="space-y-4">
        {error && <p role="alert" className="rounded-xl bg-danger/10 p-3 text-sm text-danger">{error}</p>}
        <Field label="Email" htmlFor="email" error={errors.email?.message}><Input type="email" autoComplete="email" {...invalid("email", errors.email)} {...register("email")} /></Field>
        <Field label="Password" htmlFor="password" error={errors.password?.message}><PasswordInput autoComplete="current-password" {...invalid("password", errors.password)} {...register("password")} /></Field>
        <div className="flex items-center justify-between gap-2 text-sm">
          <label className="flex items-center gap-2"><Checkbox checked={remember} onCheckedChange={(v: boolean | "indeterminate") => setRemember(v === true)} /> Remember me</label>
          <Dialog>
            <DialogTrigger asChild><Button variant="link" className="h-auto p-0">Forgot password?</Button></DialogTrigger>
            <DialogContent title="Reset your password" description="Password reset email needs the backend. This demo does not send anything.">
              <p className="text-sm">Use any 6+ character password with a demo account.</p>
            </DialogContent>
          </Dialog>
        </div>
        <Button type="submit" className="w-full" disabled={isSubmitting || !ready}>{isSubmitting ? "Signing in…" : "Login"}</Button>
        <GoogleButton label="Continue with Google" />
      </form>
      <div className="mt-6 rounded-2xl border bg-cream p-4">
        <h2 className="mb-3 text-sm font-semibold">Demo logins</h2>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {([["customer", "Customer"], ["manager", "Manager"], ["admin", "Admin"]] as const).map(([role, label]) => (
            <Button key={role} variant="outline" size="sm" disabled={!ready} onClick={() => { setValue("email", `${role}@caterpro.demo`); demo(role); }}>{label}</Button>
          ))}
        </div>
      </div>
      <p className="mt-6 text-center text-sm">New here? <Link href="/register" className="font-medium text-primary underline">Create an account</Link></p>
    </>
  );
}

const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name"),
  email: z.string().trim().email("Enter a valid email"),
  phone: z.string().regex(/^(\+?88)?01\d{3}-?\d{6}$/, "Enter a Bangladeshi mobile number"),
  password: z.string().min(8, "At least 8 characters").regex(/\d/, "Include a number"),
  confirm: z.string(),
}).refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords do not match" });

export function RegisterForm() {
  const { users, register: createAccount, ready } = useStore();
  const router = useRouter();
  const [avatar, setAvatar] = useState("");
  const [terms, setTerms] = useState(false);
  const [termsError, setTermsError] = useState("");
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema), defaultValues: { name: "", email: "", phone: "", password: "", confirm: "" },
  });
  const submit = handleSubmit(async ({ name, email, phone }) => {
    if (!terms) return setTermsError("Accept the terms to continue");
    await delay();
    if (findAccount(users, email)) return setError("email", { message: "An account with this email already exists" });
    createAccount(newCustomer({ name, email, phone, avatar }));
    toast.success("Account created. You are signed in as a customer.");
    router.push(HOME_FOR.customer);
  });
  const fields = [["name", "Full name", "text", "name"], ["email", "Email", "email", "email"], ["phone", "Contact number", "tel", "tel"]] as const;

  return (
    <>
      <h1 className="heading text-3xl">Create your account</h1>
      <p className="mt-2 mb-6 text-sm text-muted-foreground">Every new account is a Customer account. Caterers are authorised by an admin.</p>
      <form noValidate onSubmit={submit} className="space-y-4">
        <ImageUpload label="Profile image (optional)" value={avatar} onChange={setAvatar} />
        {fields.map(([key, label, type, auto]) => (
          <Field key={key} label={label} htmlFor={key} error={errors[key]?.message}><Input type={type} autoComplete={auto} {...invalid(key, errors[key])} {...register(key)} /></Field>
        ))}
        <Field label="Password" htmlFor="password" error={errors.password?.message}><PasswordInput autoComplete="new-password" {...invalid("password", errors.password)} {...register("password")} /></Field>
        <Field label="Confirm password" htmlFor="confirm" error={errors.confirm?.message}><PasswordInput autoComplete="new-password" {...invalid("confirm", errors.confirm)} {...register("confirm")} /></Field>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Checkbox id="terms" checked={terms} onCheckedChange={(v: boolean | "indeterminate") => { setTerms(v === true); setTermsError(""); }} />
          <label htmlFor="terms">I accept the</label>
          <Dialog>
            <DialogTrigger asChild><Button variant="link" className="h-auto p-0">Terms and Conditions</Button></DialogTrigger>
            <DialogContent title="Terms and Conditions" description="Placeholder terms for this demo. Replace with reviewed legal text.">
              <ul className="list-disc space-y-1 pl-5 text-sm"><li>Package prices are fixed per person.</li><li>Payment is due after the event is completed.</li><li>Only pending requests can be cancelled.</li></ul>
            </DialogContent>
          </Dialog>
          {termsError && <p role="alert" className="w-full text-xs text-danger">{termsError}</p>}
        </div>
        <Button type="submit" className="w-full" disabled={isSubmitting || !ready}>{isSubmitting ? "Creating account…" : "Register"}</Button>
        <GoogleButton label="Sign up with Google" />
      </form>
      <p className="mt-6 text-center text-sm">Already registered? <Link href="/login" className="font-medium text-primary underline">Login</Link></p>
    </>
  );
}
