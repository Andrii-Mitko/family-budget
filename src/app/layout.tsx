import type { Metadata, Viewport } from "next";
import NextTopLoader from "nextjs-toploader";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import ServiceWorkerRegistration from "@/components/pwa/ServiceWorkerRegistration";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { zakon } from "./fonts";
import AppNav from "@/components/layout/AppNav/AppNav";
import Toast from "@/components/ui/Toast/Toast";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const [t, locale] = await Promise.all([getTranslations("meta"), getLocale()]);

  return {
    metadataBase: new URL(SITE_URL),
    // Суфікс " — Family Budget" уже є в заголовках сторінок
    title: t("title"),
    description: t("description"),
    applicationName: SITE_NAME,
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "any" },
        { url: "/favicon.svg", type: "image/svg+xml" },
        { url: "/favicon-96.png", sizes: "96x96", type: "image/png" },
      ],
      apple: "/apple-icon.png",
    },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: t("title"),
      description: t("description"),
      locale: locale === "uk" ? "uk_UA" : "en_US",
      images: [{ url: "/og.png", width: 1200, height: 630, alt: SITE_NAME }],
    },
    twitter: {
      card: "summary_large_image",
      title: t("title"),
      description: t("description"),
      images: ["/og.png"],
    },
    appleWebApp: {
      capable: true,
      title: t("appTitle"),
      statusBarStyle: "black",
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#111827",
  viewportFit: "cover",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();

  return (
    <html
      lang={locale}
      className={zakon.variable}
      data-scroll-behavior="smooth"
    >
      <body>
        <NextTopLoader
          color="var(--color-accent)"
          height={3}
          showSpinner={false}
          shadow={false}
        />
        <ServiceWorkerRegistration />
        <NextIntlClientProvider>
          <AppNav />
          {children}
          <Toast />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
