import type { Metadata, Viewport } from "next";
import { zakon } from "./fonts";
import "./globals.css";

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
      <body>{children}</body>
    </html>
  );
}
