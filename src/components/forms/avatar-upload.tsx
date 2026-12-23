"use client";

import { useEffect, useId, useMemo } from "react";
import { Camera, Loader2, Trash2, UploadCloud, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);

export async function uploadAvatarToImgBB(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch("/api/upload", {
    method: "POST",
    body: formData,
  });

  const payload = (await response.json().catch(() => null)) as {
    url?: string;
    error?: string;
  } | null;

  if (!response.ok || !payload?.url) {
    throw new Error(payload?.error || "Could not upload profile photo.");
  }

  return payload.url;
}

interface AvatarUploadProps {
  file: File | null;
  onChange: (file: File | null) => void;
  currentUrl?: string;
  onRemoveCurrent?: () => void;
  uploading?: boolean;
  disabled?: boolean;
}

export function AvatarUpload({
  file,
  onChange,
  currentUrl = "",
  onRemoveCurrent,
  uploading = false,
  disabled = false,
}: AvatarUploadProps) {
  const id = useId();
  const objectUrl = useMemo(() => (file ? URL.createObjectURL(file) : ""), [file]);
  const previewUrl = objectUrl || currentUrl;

  useEffect(() => {
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [objectUrl]);

  function handleSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0];
    e.target.value = "";
    if (!selected) return;

    if (!ALLOWED_TYPES.has(selected.type)) {
      toast.error("Unsupported file format", {
        description: "Please upload a JPG, PNG, WebP, or GIF image.",
      });
      return;
    }

    if (selected.size > MAX_BYTES) {
      toast.error("Image is too large", {
        description: "Profile photo must be smaller than 5 MB.",
      });
      return;
    }

    onChange(selected);
  }

  const sizeLabel = file
    ? file.size < 1024 * 1024
      ? `${Math.max(1, Math.round(file.size / 1024))} KB`
      : `${(file.size / (1024 * 1024)).toFixed(1)} MB`
    : "";

  return (
    <div className="rounded-2xl border border-dashed bg-cream/70 p-3.5 transition-colors hover:border-primary/40 dark:bg-muted/40">
      <input
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        disabled={disabled || uploading}
        onChange={handleSelect}
        className="peer sr-only"
      />
      <div className="flex items-center gap-4">
        <label
          htmlFor={id}
          className={cn(
            "group relative grid size-16 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-full border-2 border-card bg-primary/10 text-primary shadow-sm ring-1 ring-border transition-all hover:ring-primary",
            "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring",
            (disabled || uploading) && "pointer-events-none opacity-70",
          )}
        >
          {previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={previewUrl}
              alt="Profile avatar preview"
              className="size-full object-cover"
            />
          ) : (
            <UserRound className="size-7 text-primary/70" />
          )}
          <span
            aria-hidden
            className={cn(
              "absolute inset-0 grid place-items-center bg-[#1b141d]/55 text-white opacity-0 transition-opacity group-hover:opacity-100",
              uploading && "opacity-100",
            )}
          >
            {uploading ? (
              <Loader2 className="size-5 animate-spin" />
            ) : (
              <Camera className="size-5" />
            )}
          </span>
        </label>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="text-sm font-medium">Profile photo</span>
            <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
              Optional
            </span>
          </div>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {uploading
              ? "Uploading to ImgBB…"
              : file
                ? `${file.name} · ${sizeLabel}`
                : "JPG, PNG, WebP or GIF (max 5 MB)"}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <label
              htmlFor={id}
              className={cn(
                "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border bg-card px-3 text-xs font-medium shadow-xs transition-colors hover:bg-muted",
                (disabled || uploading) && "pointer-events-none opacity-50",
              )}
            >
              <UploadCloud className="size-3.5 text-primary" />
              {previewUrl ? "Change photo" : "Upload avatar"}
            </label>
            {(file || (currentUrl && onRemoveCurrent)) && !uploading && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 px-2.5 text-xs text-danger hover:bg-danger/10 hover:text-danger"
                onClick={() => {
                  if (file) onChange(null);
                  else onRemoveCurrent?.();
                }}
                disabled={disabled}
              >
                <Trash2 className="size-3.5" />
                Remove
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
