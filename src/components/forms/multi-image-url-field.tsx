"use client";

import { useId } from "react";
import { ArrowUp, Link2, Plus, Trash2, TriangleAlert } from "lucide-react";
import { SafeImage } from "@/components/shared/safe-image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isImageUrl, isPageLink } from "./image-url-field";

interface MultiImageUrlFieldProps {
  label?: string;
  values: string[];
  onChange: (values: string[]) => void;
  error?: string;
  maxImages?: number;
  placeholder?: string;
}

/**
 * Repeatable URL input list for adding multiple external image URLs (Unsplash / Pinterest).
 * Renders a live preview per URL via SafeImage and treats the first entry as the cover image.
 */
export function MultiImageUrlField({
  label = "Package images",
  values,
  onChange,
  error,
  maxImages = 8,
  placeholder = "https://images.unsplash.com/photo-…",
}: MultiImageUrlFieldProps) {
  const baseId = useId();
  const rows = values.length > 0 ? values : [""];

  function updateAt(index: number, nextValue: string) {
    const next = [...rows];
    next[index] = nextValue;
    onChange(next);
  }

  function addRow() {
    if (rows.length >= maxImages) return;
    onChange([...rows, ""]);
  }

  function removeAt(index: number) {
    if (rows.length === 1) {
      onChange([""]);
      return;
    }
    onChange(rows.filter((_, i) => i !== index));
  }

  function makeCover(index: number) {
    if (index === 0) return;
    const next = [...rows];
    const [picked] = next.splice(index, 1);
    next.unshift(picked);
    onChange(next);
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={`${baseId}-0`} className="text-sm font-medium">
          {label} ({rows.filter((v) => v.trim().length > 0).length}/{maxImages})
        </label>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={addRow}
          disabled={rows.length >= maxImages}
        >
          <Plus />
          Add image URL
        </Button>
      </div>

      <p className="text-xs text-muted-foreground">
        Paste one or more direct image links (the first image is used as the cover).
      </p>

      <div className="space-y-3">
        {rows.map((value, index) => {
          const trimmed = value.trim();
          const previewable = isImageUrl(trimmed);
          const pageLink = previewable && isPageLink(trimmed);
          const rowError =
            trimmed && pageLink
              ? "That is a page link — paste the direct image address instead."
              : trimmed && !previewable
                ? "Enter a valid image URL starting with https://."
                : "";

          return (
            <div
              key={`${baseId}-${index}`}
              className="flex flex-col gap-3 rounded-xl border bg-cream/40 p-3 sm:flex-row sm:items-center dark:bg-muted/30"
            >
              <div className="relative size-16 shrink-0 overflow-hidden rounded-lg border bg-muted">
                {previewable && (
                  <SafeImage
                    src={trimmed}
                    alt={`${label} ${index + 1} preview`}
                    sizes="64px"
                  />
                )}
                {index === 0 && (
                  <span className="absolute right-1 bottom-1 left-1 rounded bg-black/70 px-1 py-0.5 text-center text-[10px] font-medium text-white">
                    Cover
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="relative">
                  <Link2
                    aria-hidden
                    className="pointer-events-none absolute top-3 left-3 size-4 text-muted-foreground"
                  />
                  <Input
                    id={`${baseId}-${index}`}
                    type="url"
                    inputMode="url"
                    autoComplete="off"
                    spellCheck={false}
                    className="pl-9"
                    placeholder={placeholder}
                    value={value}
                    aria-invalid={!!rowError || (!!error && index === 0)}
                    onChange={(e) => updateAt(index, e.target.value)}
                  />
                </div>

                {rowError && (
                  <p className="flex items-start gap-1.5 text-xs text-danger">
                    <TriangleAlert aria-hidden className="mt-0.5 size-3.5 shrink-0" />
                    {rowError}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-1 self-end sm:self-center">
                {index > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    title="Set as cover image"
                    aria-label={`Set image ${index + 1} as cover`}
                    onClick={() => makeCover(index)}
                  >
                    <ArrowUp />
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="text-danger hover:bg-danger/10 hover:text-danger"
                  aria-label={`Remove image ${index + 1}`}
                  onClick={() => removeAt(index)}
                >
                  <Trash2 />
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
