import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { withSentryConfig } from "@sentry/nextjs/config";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const isDev = process.env.NODE_ENV !== "production";

// Адреса для звітів CSP у Sentry, будується з DSN проєкту
const getCspReportUri = (dsn: string | undefined): string | null => {
  if (!dsn) {
    return null;
  }

  try {
    const url = new URL(dsn);
    const projectId = url.pathname.replaceAll("/", "");

    if (!url.username || !projectId) {
      return null;
    }

    const environment = process.env.VERCEL_ENV ?? "development";

    return `${url.protocol}//${url.host}/api/${projectId}/security/?sentry_key=${url.username}&sentry_environment=${environment}`;
  } catch {
    return null;
  }
};

const cspReportUri = getCspReportUri(process.env.NEXT_PUBLIC_SENTRY_DSN);

const cspDirectives: Record<string, string[]> = {
  "default-src": ["'self'"],
  // Next.js вставляє вбудовані скрипти; у розробці ще потрібен eval
  "script-src": [
    "'self'",
    "'unsafe-inline'",
    ...(isDev ? ["'unsafe-eval'"] : []),
  ],
  "style-src": ["'self'", "'unsafe-inline'"],
  "img-src": ["'self'", "data:", "blob:", "https://res.cloudinary.com"],
  "font-src": ["'self'"],
  "connect-src": ["'self'", "https://*.sentry.io"],
  "worker-src": ["'self'"],
  "manifest-src": ["'self'"],
  "frame-src": ["'none'"],
  "frame-ancestors": ["'none'"],
  "object-src": ["'none'"],
  "base-uri": ["'self'"],
  "form-action": ["'self'"],
  ...(cspReportUri ? { "report-uri": [cspReportUri] } : {}),
};

const contentSecurityPolicy = Object.entries(cspDirectives)
  .map(([name, values]) => `${name} ${values.join(" ")}`)
  .join("; ");

const securityHeaders = [
  // Сайт не можна вбудувати в чужий iframe (захист від clickjacking)
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value:
      "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
  },
  // Поки лише звіти про порушення; коли їх не буде, перейменувати на Content-Security-Policy
  { key: "Content-Security-Policy-Report-Only", value: contentSecurityPolicy },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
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
        source: "/:path*",
        headers: securityHeaders,
      },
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
