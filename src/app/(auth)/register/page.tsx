import type { Metadata } from "next";
import { RegisterForm } from "@/components/forms/auth-forms";

export const metadata: Metadata = { title: "Register" };

export default function Page() {
  return <RegisterForm />;
}
