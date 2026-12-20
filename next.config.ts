import type { NextConfig } from "next";
import { REMOTE_IMAGE_PATTERNS } from "./src/lib/remote-images";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [...REMOTE_IMAGE_PATTERNS],
  },
};

export default nextConfig;
