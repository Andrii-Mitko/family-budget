import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Лише публічні сторінки
const publicPaths = ["/login", "/register", "/install"] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  return publicPaths.map((path) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: "monthly",
    priority: path === "/login" ? 1 : 0.6,
  }));
}
