export const config = {
  matcher: [
    // Исключаем статику, служебные файлы и файл подтверждения Google
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|robots.txt|sitemap.xml|google[a-z0-9]+\\.html).*)",
  ],
};
