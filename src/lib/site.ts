export const SITE_NAME = "Family Budget";

// Базова адреса для canonical, sitemap і Open Graph
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  "https://family-budget-gamma-lilac.vercel.app";

// Сторінка завантаження Android-застосунку (збірка EAS).
// Після нової збірки онови адресу тут або задай NEXT_PUBLIC_ANDROID_APP_URL у Vercel
export const ANDROID_APP_URL =
  process.env.NEXT_PUBLIC_ANDROID_APP_URL ??
  "https://expo.dev/accounts/andrii-mitko/projects/family-budget/builds/3fc4d666-8529-4993-a3c6-bbdcdc6ff4bd";
