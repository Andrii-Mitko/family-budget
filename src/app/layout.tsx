import type { Metadata } from "next";
import { zakon } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "Family Budget",
  description: "Family Budget — облік сімейного бюджету",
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
