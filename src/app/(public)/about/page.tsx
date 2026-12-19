import type { Metadata } from "next";
import Link from "next/link";
import { HandHeart, ReceiptText, ShieldCheck } from "lucide-react";
import { Reveal } from "@/components/shared/motion";
import { SafeImage } from "@/components/shared/safe-image";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { IMG } from "@/lib/images";

export const metadata: Metadata = { title: "About Us" };

const VALUES = [
  [ShieldCheck, "Trust first", "Caterers join only when an admin authorises them."],
  [ReceiptText, "Clear pricing", "One fixed price per person. The total is price times guests."],
  [HandHeart, "Fair to both sides", "Hosts pay after the event. Caterers get a clear, confirmed request."],
] as const;
const ROLES = [
  ["Hosts", "Browse menus, request a date, follow progress and pay after completion."],
  ["Catering managers", "Publish packages with menus, answer requests and run events."],
  ["Administrators", "Look after accounts, categories, listings and transactions."],
];

export default function AboutPage() {
  return (
    <div className="container-page py-12">
      <Reveal className="grid grid-cols-1 items-end gap-8 lg:grid-cols-2">
        <h1 className="heading text-4xl sm:text-6xl">We help people host without the headache.</h1>
        <p className="text-lg text-muted-foreground">CaterPro is a catering service management platform. It brings package discovery, booking requests, event progress and payments into one place for hosts and caterers in Bangladesh.</p>
      </Reveal>
      <div className="relative mt-10 aspect-[16/7] overflow-hidden rounded-3xl"><SafeImage src={IMG.banquet} alt="A catered banquet" priority sizes="100vw" /></div>
      <div className="mt-16 grid grid-cols-1 gap-5 md:grid-cols-3">
        {VALUES.map(([Icon, title, text], i) => (
          <Reveal key={title} delay={i * 0.1}><Card className="h-full p-7"><Icon className="size-7 text-gold-ink" /><h2 className="mt-4 text-lg font-semibold">{title}</h2><p className="mt-2 text-sm text-muted-foreground">{text}</p></Card></Reveal>
        ))}
      </div>
      <section className="mt-16 grid grid-cols-1 gap-10 lg:grid-cols-[1fr_1.4fr]">
        <h2 className="heading text-3xl">Built for three kinds of people</h2>
        <dl className="divide-y">{ROLES.map(([t, d]) => <div key={t} className="py-4"><dt className="font-semibold">{t}</dt><dd className="text-muted-foreground">{d}</dd></div>)}</dl>
      </section>
      <div className="mt-14 flex flex-wrap justify-center gap-3">
        <Button asChild size="lg"><Link href="/packages">Explore packages</Link></Button>
        <Button asChild size="lg" variant="outline"><Link href="/contact">Talk to us</Link></Button>
      </div>
    </div>
  );
}
