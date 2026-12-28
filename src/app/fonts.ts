import localFont from "next/font/local";

// Лише накреслення, які є на сторінках: Next.js завантажує кожне з них
// наперед. Курсиву на сайті немає; якщо з'явиться, додайте його сюди
export const zakon = localFont({
  src: [
    {
      path: "./fonts/Zakon-Regular.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/Zakon-Bold.woff2",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-zakon",
  display: "swap",
});
