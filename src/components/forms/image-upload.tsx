"use client";

import { useId } from "react";
import { ImagePlus, X } from "lucide-react";
import { toast } from "react-toastify";
import { SafeImage } from "@/components/shared/safe-image";
import { Button } from "@/components/ui/button";

/** Downscales in the browser so previews fit in localStorage. Later: upload to storage and keep the URL. */
function resize(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      const scale = Math.min(1, 700 / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.75));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("bad image")); };
    img.src = url;
  });
}

export function ImageUpload({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <span className="text-sm font-medium">{label}</span>
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative size-24 overflow-hidden rounded-xl border bg-muted">
          {value && <SafeImage src={value} alt={`${label} preview`} sizes="96px" />}
        </div>
        <input id={id} type="file" accept="image/*" className="peer sr-only"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            if (!file.type.startsWith("image/") || file.size > 5_000_000) return void toast.error("Choose an image under 5 MB.");
            try { onChange(await resize(file)); } catch { toast.error("That image could not be read."); }
          }} />
        <label htmlFor={id} className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm hover:bg-muted peer-focus-visible:outline-2 peer-focus-visible:outline-ring">
          <ImagePlus className="size-4" /> {value ? "Replace" : "Upload"}
        </label>
        {value && <Button variant="ghost" size="sm" onClick={() => onChange("")}><X /> Remove</Button>}
      </div>
    </div>
  );
}
