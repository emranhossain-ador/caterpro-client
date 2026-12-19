"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, Users } from "lucide-react";
import { toast } from "sonner";
import { SafeImage } from "@/components/shared/safe-image";
import { Button } from "@/components/ui/button";
import { useStore } from "@/hooks/use-store";
import { taka } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { CateringPackage } from "@/types";

export function WishButton({ id, className }: { id: string; className?: string }) {
  const { user, wishlist, toggleWish } = useStore();
  const router = useRouter();
  const saved = !!user && (wishlist[user.id] ?? []).includes(id);
  if (user && user.role !== "customer") return null;
  return (
    <Button variant="outline" size="icon" className={cn("bg-card", className)} aria-pressed={saved} aria-label={saved ? "Remove from saved" : "Save package"}
      onClick={() => {
        if (!user) { toast.info("Sign in as a customer to save packages"); router.push("/login"); return; }
        toggleWish(user.id, id);
        toast.success(saved ? "Removed from saved packages" : "Package saved");
      }}>
      <Heart className={saved ? "fill-current text-danger" : ""} />
    </Button>
  );
}

export function PackageCard({ pkg }: { pkg: CateringPackage }) {
  const { categories } = useStore();
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border bg-card transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
      <div className="relative aspect-[4/3] overflow-hidden">
        <SafeImage src={pkg.image} alt={pkg.name} className="transition-transform duration-500 group-hover:scale-105" />
        <span className="absolute top-3 left-3 rounded-full bg-card/95 px-3 py-1 text-xs font-medium">{categories.find((c) => c.id === pkg.categoryId)?.name ?? "Catering"}</span>
        <WishButton id={pkg.id} className="absolute top-3 right-3" />
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="heading text-lg">{pkg.name}</h3>
        <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{pkg.description}</p>
        <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground"><Users className="size-3.5" />Minimum {pkg.minGuests} guests</p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
          <p><span className="text-xl font-semibold">{taka(pkg.price)}</span><span className="text-sm text-muted-foreground"> / person</span></p>
          <Button asChild size="sm"><Link href={`/packages/${pkg.id}`} aria-label={`View details of ${pkg.name}`}>View Details</Link></Button>
        </div>
      </div>
    </article>
  );
}
