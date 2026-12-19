import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Logo } from "./common";

export function StatusPage({ code, title, text }: { code: string; title: string; text: string }) {
  return (
    <main id="main" className="flex min-h-dvh flex-col items-center justify-center bg-cream px-6 text-center">
      <Logo className="mb-10" />
      <p className="heading text-7xl text-gold-ink">{code}</p>
      <h1 className="heading mt-4 text-3xl">{title}</h1>
      <p className="mt-3 max-w-md text-muted-foreground">{text}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button asChild><Link href="/">Back to home</Link></Button>
        <Button asChild variant="outline"><Link href="/login">Sign in</Link></Button>
      </div>
    </main>
  );
}
