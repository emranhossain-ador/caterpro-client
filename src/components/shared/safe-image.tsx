"use client";

import Image from "next/image";
import { useState } from "react";
import { UtensilsCrossed } from "lucide-react";
import { cn } from "@/lib/utils";

/** Fills its parent. Parent sets the size and aspect ratio. */
export function SafeImage({ src, alt, className, sizes = "(max-width: 768px) 100vw, 40vw", priority }:
  { src: string; alt: string; className?: string; sizes?: string; priority?: boolean }) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!src || failed === src)
    return (
      <span role="img" aria-label={alt} className={cn("absolute inset-0 grid place-items-center bg-gradient-to-br from-[#145c45] to-[#101b18] text-[#d5a85b]", className)}>
        <UtensilsCrossed className="size-1/4 max-h-10 max-w-10" />
      </span>
    );
  return (
    <Image
      src={src} alt={alt} fill sizes={sizes} priority={priority}
      unoptimized={!src.startsWith("https://")}
      onError={() => setFailed(src)}
      className={cn("object-cover", className)}
    />
  );
}
