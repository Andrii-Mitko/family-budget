import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, apiError } from "@/lib/api";
import { objectIdSchema } from "@/lib/validations/budget";

export type IdRouteContext = { params: Promise<{ id: string }> };

// Невалідний id одразу дає 404, щоб не ходити в базу
export async function parseRouteId(context: IdRouteContext): Promise<string> {
  const id = objectIdSchema.safeParse((await context.params).id);

  if (!id.success) {
    throw new ApiError(404, "notFound");
  }

  return id.data;
}

// Тіло запиту за схемою; помилки полів повертаються як 400 validation
export async function parseBody<Schema extends z.ZodType>(
  request: Request,
  schema: Schema,
): Promise<z.infer<Schema> | Response> {
  const body: unknown = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    return apiError(
      400,
      "validation",
      z.flattenError(parsed.error).fieldErrors as Record<
        string,
        string[] | undefined
      >,
    );
  }

  return parsed.data;
}

// Результат будь-якого сервісу налаштувань: постійні статті, розділи, категорії
type ServiceResult =
  | { ok: true; id: string; hidden?: boolean }
  | { ok: false; code: string };

// Не знайдено → 404, така назва вже є (groupExists, categoryExists) → 409
export function settingsResponse(
  result: ServiceResult,
  successStatus = 200,
): Response {
  if (!result.ok) {
    return apiError(result.code.endsWith("Exists") ? 409 : 404, result.code);
  }

  return NextResponse.json(
    { id: result.id, hidden: result.hidden },
    { status: successStatus },
  );
}
