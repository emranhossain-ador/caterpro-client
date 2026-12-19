import { NextResponse } from "next/server";

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);

function resolveImgBBEndpoint(raw: string): string {
  const value = raw.trim();
  if (value.startsWith("https://") || value.startsWith("http://")) {
    return value;
  }
  return `https://api.imgbb.com/1/upload?key=${encodeURIComponent(value)}`;
}

export async function POST(request: Request) {
  const envValue = process.env.IMAGE_BB_URL;
  if (!envValue?.trim()) {
    return NextResponse.json(
      { error: "Image upload service is not configured." },
      { status: 500 },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Invalid upload payload." },
      { status: 400 },
    );
  }

  const file = formData.get("file") ?? formData.get("image");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Please select an image file to upload." },
      { status: 400 },
    );
  }

  if (!ALLOWED_TYPES.has(file.type)) {
    return NextResponse.json(
      { error: "Only JPG, PNG, WebP, or GIF images are allowed." },
      { status: 400 },
    );
  }

  if (file.size === 0 || file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: "Image must be smaller than 5 MB." },
      { status: 400 },
    );
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const base64 = buffer.toString("base64");

    const imgbbBody = new FormData();
    imgbbBody.append("image", base64);
    if (file.name) {
      imgbbBody.append("name", file.name.replace(/\.[^/.]+$/, "").slice(0, 60));
    }

    const endpoint = resolveImgBBEndpoint(envValue);
    const res = await fetch(endpoint, {
      method: "POST",
      body: imgbbBody,
      cache: "no-store",
    });

    const json = (await res.json().catch(() => null)) as {
      success?: boolean;
      data?: { display_url?: string; url?: string };
      error?: { message?: string };
    } | null;

    if (!res.ok || !json?.success) {
      return NextResponse.json(
        { error: json?.error?.message || "Failed to upload image to ImgBB." },
        { status: 502 },
      );
    }

    const url = json.data?.display_url || json.data?.url;
    if (!url || !url.startsWith("https://")) {
      return NextResponse.json(
        { error: "ImgBB did not return a valid image URL." },
        { status: 502 },
      );
    }

    return NextResponse.json({ url }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unable to reach the image upload service. Please try again." },
      { status: 502 },
    );
  }
}
