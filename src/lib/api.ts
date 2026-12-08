import "server-only";
import { NextResponse } from "next/server";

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
