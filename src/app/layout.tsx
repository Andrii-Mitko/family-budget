import type { Metadata, Viewport } from "next";
import { zakon } from "./fonts";
import "./globals.css";
import ServiceWorkerRegistration from "@/components/pwa/ServiceWorkerRegistration";
import NextTopLoader from "nextjs-toploader";
import { NextIntlClientProvider } from "next-intl";
import { getLocale } from "next-intl/server";

export const metadata: Metadata = {
  title: "Family Budget",
  description: "Family Budget — облік сімейного бюджету",
  appleWebApp: {
    capable: true,
    title: "Бюджет",
    statusBarStyle: "black",
  },
};

export const viewport: Viewport = {
  themeColor: "#111827",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();

  return (
    <html lang={locale} className={zakon.variable}>
      <body>
        <NextTopLoader
          color="var(--color-accent)"
          height={3}
          showSpinner={false}
          shadow={false}
        />
        <ServiceWorkerRegistration />
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
