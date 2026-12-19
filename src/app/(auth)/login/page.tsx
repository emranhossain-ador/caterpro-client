import type { Metadata } from "next";
import { LoginForm } from "@/components/forms/auth-forms";

export const metadata: Metadata = { title: "Login" };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return <LoginForm next={next} />;
}
