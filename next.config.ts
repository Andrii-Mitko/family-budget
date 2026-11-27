import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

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

export default withNextIntl(nextConfig);
