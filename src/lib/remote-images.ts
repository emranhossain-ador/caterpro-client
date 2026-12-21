/** Hostnames the image optimizer may fetch from — one list shared by next.config.ts and SafeImage. */
export const REMOTE_IMAGE_HOSTNAMES = [
  "images.unsplash.com/*",
  "images.unsplash.com",
  "plus.unsplash.com",
  "i.ibb.co",
  "i.ibb.co.com",
  "lh3.googleusercontent.com",
] as const;

export const REMOTE_IMAGE_PATTERNS = REMOTE_IMAGE_HOSTNAMES.map((hostname) => ({
  protocol: "https" as const,
  hostname,
}));

/**
 * next/image throws for external hosts that are not in remotePatterns, so links the admin pastes
 * (any Unsplash/Pinterest URL) must be rendered with a plain <img> instead.
 */
export function canOptimizeImage(src: string): boolean {
  if (src.startsWith("/")) return true; // internal path
  if (!src.startsWith("https://")) return false; // data:, http:, blob: …
  try {
    const { hostname } = new URL(src);
    return REMOTE_IMAGE_HOSTNAMES.some((host) => hostname === host || hostname.endsWith(`.${host}`));
  } catch {
    return false;
  }
}
