import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
  experimental: {
    // За замовчуванням ліміт 1 МБ, фото не пройде
    serverActions: { bodySizeLimit: "5mb" },
  },
  reactCompiler: true,
};

export default nextConfig;
