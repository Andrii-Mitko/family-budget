import { z } from "zod";
import { ApiError, apiError, withApi } from "@/lib/api";
import { expenseResponse } from "@/lib/api-expenses";
import { requireApiUser } from "@/lib/session";
import { expenseSchema, objectIdSchema } from "@/lib/validations/budget";
import { deleteExpense, updateExpense } from "@/services/expenses";

type RouteContext = { params: Promise<{ id: string }> };

// Невалідний id одразу дає 404, щоб не ходити в базу
async function parseId(context: RouteContext): Promise<string> {
  const id = objectIdSchema.safeParse((await context.params).id);

  if (!id.success) {
    throw new ApiError(404, "expenseNotFound");
  }

  return id.data;
}

// Редагувати витрату: { categoryId, amount, date, comment? }
export const PATCH = withApi(
  async (request: Request, context: RouteContext) => {
    const user = await requireApiUser();
    const id = await parseId(context);
    const body: unknown = await request.json().catch(() => null);
    const parsed = expenseSchema.safeParse(body);

    if (!parsed.success) {
      return apiError(
        400,
        "validation",
        z.flattenError(parsed.error).fieldErrors,
      );
    }

    return expenseResponse(await updateExpense(user, id, parsed.data));
  },
);

// Видалити витрату
export const DELETE = withApi(
  async (_request: Request, context: RouteContext) => {
    const user = await requireApiUser();
    const id = await parseId(context);

    return expenseResponse(await deleteExpense(user, id));
  },
);
