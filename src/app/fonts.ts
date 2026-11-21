import localFont from "next/font/local";

export const zakon = localFont({
  src: [
    {
      path: "./fonts/Zakon-Regular.ttf",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/Zakon-Italic.ttf",
      weight: "400",
      style: "italic",
    },
    {
      path: "./fonts/Zakon-Bold.ttf",
      weight: "700",
      style: "normal",
    },
    {
      path: "./fonts/Zakon-BoldItalic.ttf",
      weight: "700",
      style: "italic",
    },
  ],
  variable: "--font-zakon",
  display: "swap",
});
