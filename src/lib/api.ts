import "server-only";
import { NextResponse } from "next/server";
import {
  defaultLocale,
  intlLocales,
  isLocale,
  type Locale,
} from "@/i18n/config";

export type ApiErrorBody = {
  code: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

// Кидається з будь-якого місця обробника, withApi перетворить її на JSON
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
  ) {
    super(code);
  }
}

export function apiError(
  status: number,
  code: string,
  fieldErrors?: ApiErrorBody["fieldErrors"],
): NextResponse<ApiErrorBody> {
  return NextResponse.json({ code, fieldErrors }, { status });
}

// Обгортка для Route Handlers мобільного API: єдиний формат помилок
export function withApi<Args extends unknown[]>(
  handler: (...args: Args) => Promise<Response>,
) {
  return async (...args: Args): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (error) {
      if (error instanceof ApiError) {
        return apiError(error.status, error.code);
      }

      console.error("Помилка API", error);

      return apiError(500, "unknown");
    }
  };
}

export type ApiLocale = {
  // uk або en, для перекладів next-intl
  locale: Locale;
  // uk-UA або en-US, для Intl (дати, час, суми)
  intlLocale: string;
};

// Мобілка не має cookie locale, тому мову беремо з Accept-Language
export function getApiLocale(request: Request): ApiLocale {
  const header = request.headers.get("accept-language") ?? "";
  const tag = header.split(",")[0]?.split("-")[0]?.trim().toLowerCase();
  const locale = isLocale(tag) ? tag : defaultLocale;

  return { locale, intlLocale: intlLocales[locale] };
}
