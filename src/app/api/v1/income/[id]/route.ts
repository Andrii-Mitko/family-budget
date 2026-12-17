import { ApiError, apiError, getApiLocale, withApi } from "@/lib/api";
import { getIncomeSchema, incomeResponse } from "@/lib/api-income";
import { requireApiUser } from "@/lib/session";
import { objectIdSchema } from "@/lib/validations/budget";
import { deleteIncome, updateIncome } from "@/services/income";
import { translateFieldErrors } from "@/lib/field-errors";

type RouteContext = { params: Promise<{ id: string }> };

// Невалідний id одразу дає 404, щоб не ходити в базу
async function parseId(context: RouteContext): Promise<string> {
  const id = objectIdSchema.safeParse((await context.params).id);

  if (!id.success) {
    throw new ApiError(404, "incomeNotFound");
  }

  return id.data;
}

// Редагувати дохід: { title, amount, date, comment? }
export const PATCH = withApi(
  async (request: Request, context: RouteContext) => {
    const user = await requireApiUser();
    const id = await parseId(context);
    const schema = await getIncomeSchema(getApiLocale(request));
    const body: unknown = await request.json().catch(() => null);
    const parsed = schema.safeParse(body);

    if (!parsed.success) {
      return apiError(
        400,
        "validation",
        await translateFieldErrors(parsed.error, getApiLocale(request).locale),
      );
    }

    return incomeResponse(await updateIncome(user, id, parsed.data));
  },
);

// Видалити дохід, зокрема перенос залишку
export const DELETE = withApi(
  async (_request: Request, context: RouteContext) => {
    const user = await requireApiUser();
    const id = await parseId(context);

    return incomeResponse(await deleteIncome(user, id));
  },
);
