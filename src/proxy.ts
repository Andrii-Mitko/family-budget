import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

// Публічні сторінки, доступні без входу
const publicPaths = [
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/install",
  "/offline",
  "/privacy",
  "/terms",
];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isPublic = publicPaths.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
  const hasSession = Boolean(getSessionCookie(request));

  // Швидкий редирект за cookie; справжня перевірка прав лишається в requireUser()
  if (!isPublic && !hasSession) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // Виключаємо API, статику, службові файли, SEO-файли й файл підтвердження Google
    "/((?!api|_next/static|_next/image|favicon\\.ico|favicon\\.svg|manifest\\.webmanifest|sw\\.js|robots\\.txt|sitemap\\.xml|google[a-z0-9]+\\.html|.*\\.(?:png|jpg|jpeg|svg|webp|ico|woff2?|ttf)$).*)",
  ],
};
