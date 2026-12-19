import type { Metadata } from "next";
import { Mail, MapPin, Phone } from "lucide-react";
import { ContactForm } from "@/components/forms/contact-form";
import { Card } from "@/components/ui/card";
import { CONTACT } from "@/lib/constants";

export const metadata: Metadata = { title: "Contact Us" };

export default async function Page({ searchParams }: { searchParams: Promise<{ subject?: string }> }) {
  const { subject } = await searchParams;
  return (
    <div className="container-page grid grid-cols-1 gap-10 py-12 lg:grid-cols-[1fr_1.4fr]">
      <div>
        <p className="eyebrow">Contact</p>
        <h1 className="heading mt-2 text-4xl sm:text-5xl">Let us plan it together.</h1>
        <p className="mt-4 text-muted-foreground">Questions about a booking, or want to list your catering business? Send a message.</p>
        <ul className="mt-8 space-y-4 [&_li]:flex [&_li]:items-center [&_li]:gap-3 [&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:text-gold-ink">
          <li><MapPin />{CONTACT.address}</li><li><Phone />{CONTACT.phone}</li><li><Mail />{CONTACT.email}</li>
        </ul>
      </div>
      <Card className="sm:p-8"><ContactForm key={subject} subject={subject} /></Card>
    </div>
  );
}
