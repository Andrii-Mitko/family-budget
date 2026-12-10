export const SITE_NAME = "Family Budget";

// Базова адреса для canonical, sitemap і Open Graph
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  "https://family-budget-gamma-lilac.vercel.app";

// Сторінка завантаження Android-застосунку (збірка EAS).
// Після нової збірки онови адресу тут або задай NEXT_PUBLIC_ANDROID_APP_URL у Vercel
export const ANDROID_APP_URL =
  process.env.NEXT_PUBLIC_ANDROID_APP_URL ??
  "https://expo.dev/accounts/andrii-mitko/projects/family-budget/builds/4bb5050b-4074-450c-a0fe-ba1124d043ab";
