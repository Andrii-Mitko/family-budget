import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import {
  canManageAdmins,
  canManageSettings,
  type MemberStatus,
  type Role,
} from "@/lib/permissions";
import { Member } from "@/models/Member";
import { ApiError } from "@/lib/api";

export type CurrentUser = {
  userId: string;
  familyId: string;
  displayName: string;
  // Пошта акаунта: показуємо в картці профілю в меню
  email: string;
  // "preset:cat" або URL фото в Cloudinary
  avatar: string | null;
  role: Role;
  status: MemberStatus;
};

// cache() — один запит до БД на рендер
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  // До getSession: better-auth ходить у той самий клієнт, який драйвер міг закрити після збою Atlas
  await connectDB();

  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return null;
  }

  const member = await Member.findOne({ userId: session.user.id }).lean();

  if (!member) {
    return null;
  }

  return {
    userId: member.userId,
    familyId: member.familyId.toString(),
    displayName: member.displayName,
    email: session.user.email,
    avatar: member.avatar ?? null,
    role: member.role,
    status: member.status,
  };
});

// Перевірка прав — завжди тут, а не лише в proxy.ts
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (user.status !== "active") {
    redirect("/pending");
  }

  return user;
}

export async function requireApiUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();

  if (!user) {
    throw new ApiError(401, "unauthorized");
  }

  if (user.status !== "active") {
    throw new ApiError(403, "pending");
  }

  return user;
}

// Для API: керуючий або власник, інакше 403
export async function requireApiAdmin(): Promise<CurrentUser> {
  const user = await requireApiUser();

  if (!canManageSettings(user.role)) {
    throw new ApiError(403, "forbidden");
  }

  return user;
}

// Для API: лише глава сім’ї, інакше 403
export async function requireApiOwner(): Promise<CurrentUser> {
  const user = await requireApiUser();

  if (!canManageAdmins(user.role)) {
    throw new ApiError(403, "forbidden");
  }

  return user;
}

export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser();

  if (!canManageSettings(user.role)) {
    redirect("/");
  }

  return user;
}

export async function requireOwner(): Promise<CurrentUser> {
  const user = await requireUser();

  if (!canManageAdmins(user.role)) {
    redirect("/");
  }

  return user;
}

// Для сторінок входу: користувача із сесією відправляємо далі.
// Перевірка справжня (сесія + Member), а не лише cookie, тому петлі редиректів не буде
export async function redirectIfSignedIn(): Promise<void> {
  const user = await getCurrentUser();

  if (!user) {
    return;
  }

  redirect(user.status === "active" ? "/" : "/pending");
}
