"use client";

import Link from "next/link";
import { EmptyState } from "@/components/shared/common";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main id="main" className="container-page py-24">
      <EmptyState title="Something went wrong" text="This page hit an unexpected error. Try again, or return home."
        action={<div className="flex gap-2"><Button onClick={reset}>Try again</Button><Button asChild variant="outline"><Link href="/">Home</Link></Button></div>} />
    </main>
  );
}
