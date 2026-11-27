"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { locales, LOCALE_COOKIE } from "@/i18n/config";

const localeSchema = z.enum(locales);

export async function setLocale(value: string): Promise<void> {
  const parsed = localeSchema.safeParse(value);

  if (!parsed.success) {
    return;
  }

  (await cookies()).set(LOCALE_COOKIE, parsed.data, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });

  // Перерендерити всі сторінки з новою мовою
  revalidatePath("/", "layout");
}
