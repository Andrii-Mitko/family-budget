import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { withSentryConfig } from "@sentry/nextjs/config";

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
  async headers() {
    return [
      {
        source:
          "/:path(expenses|month|statistics|settings|profile|pending|offline|reset-password|forgot-password)",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};

export default withSentryConfig(withNextIntl(nextConfig), {
  org: "family-budget",
  project: "family-budget",
  silent: !process.env.CI,
});
