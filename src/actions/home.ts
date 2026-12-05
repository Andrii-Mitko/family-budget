"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { HOME_VIEW_COOKIE, homeViewSchema } from "@/lib/home-view";
import { requireUser } from "@/lib/session";

export async function setHomeViewAction(formData: FormData): Promise<void> {
  await requireUser();

  const parsed = homeViewSchema.safeParse(formData.get("view"));
  if (!parsed.success) return;

  (await cookies()).set(HOME_VIEW_COOKIE, parsed.data, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });

  revalidatePath("/");
}
