import type { Metadata, Viewport } from "next";
import { zakon } from "./fonts";
import "./globals.css";
import ServiceWorkerRegistration from "@/components/pwa/ServiceWorkerRegistration";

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

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="uk" className={zakon.variable}>
      <body>
        <ServiceWorkerRegistration />
        {children}
      </body>
    </html>
  );
}
