"use client";

import { useId } from "react";
import { Link2, TriangleAlert, X } from "lucide-react";
import { SafeImage } from "@/components/shared/safe-image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** True when the value is a pasteable http(s) link (Unsplash, Pinterest, …). */
export function isImageUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const url = new URL(trimmed);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * Catches "share" links (unsplash.com/photos/…, pinterest.com/pin/…) that are not the image itself.
 * Image CDNs are matched exactly so `images.unsplash.com` / `plus.unsplash.com` never count as pages.
 */
export function isPageLink(value: string): boolean {
  if (!isImageUrl(value)) return false;
  const url = new URL(value.trim());
  const host = url.hostname.toLowerCase().replace(/^www\./, "");

  const isPageHost =
    host === "unsplash.com" ||
    host === "pin.it" ||
    host === "pinterest.com" ||
    host.endsWith(".pinterest.com");

  if (!isPageHost) return false;
  return !/\.(png|jpe?g|webp|gif|avif|svg)$/i.test(url.pathname);
}

interface ImageUrlFieldProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  id?: string;
  placeholder?: string;
}

/**
 * Text field for pasting an external image URL (Unsplash / Pinterest) instead of uploading a file.
 * Renders a live preview through SafeImage, which falls back gracefully when the link is broken.
 */
export function ImageUrlField({
  label = "Image URL",
  value,
  onChange,
  error,
  id,
  placeholder = "https://images.unsplash.com/photo-…",
}: ImageUrlFieldProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const trimmed = value.trim();
  const previewable = isImageUrl(trimmed);
  const pageLink = previewable && isPageLink(trimmed);

  return (
    <div className="space-y-1.5">
      <label htmlFor={fieldId} className="text-sm font-medium">
        {label}
      </label>

      <div className="relative">
        <Link2 aria-hidden className="pointer-events-none absolute top-3 left-3 size-4 text-muted-foreground" />
        <Input
          id={fieldId}
          type="url"
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          className="pr-9 pl-9"
          placeholder={placeholder}
          value={value}
          aria-invalid={!!error}
          onChange={(e) => onChange(e.target.value)}
        />
        {value ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Clear ${label}`}
            className="absolute top-1.5 right-1.5 size-7"
            onClick={() => onChange("")}
          >
            <X />
          </Button>
        ) : null}
      </div>

      <div className="flex items-start gap-3">
        <div className="relative size-20 shrink-0 overflow-hidden rounded-xl border bg-muted">
          {previewable && <SafeImage src={trimmed} alt={`${label} preview`} sizes="80px" />}
        </div>
        <div className="min-w-0 space-y-1 pt-1">
          <p className="text-xs text-muted-foreground">
            Paste a direct image link — right-click the image on Unsplash or Pinterest and choose
            &ldquo;Copy image address&rdquo;.
          </p>
          {pageLink && !error ? (
            <p className="flex items-start gap-1.5 text-xs text-gold-ink">
              <TriangleAlert aria-hidden className="mt-0.5 size-3.5 shrink-0" />
              That is a page link, not the image itself.
            </p>
          ) : null}
          {error ? (
            <p role="alert" className="text-xs text-danger">
              {error}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
