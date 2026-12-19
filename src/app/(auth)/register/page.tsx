import type { Metadata } from "next";
import { RegisterForm } from "@/components/forms/register-form";

export const metadata: Metadata = {
  title: "Register",
  description: "Create a CaterPro customer account to browse packages and book catering.",
};

export default function Page() {
  return <RegisterForm />;
}
