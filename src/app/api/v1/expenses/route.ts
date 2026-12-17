import { apiError, withApi, getApiLocale } from "@/lib/api";
import { expenseResponse } from "@/lib/api-expenses";
import { getTodayIso } from "@/lib/format";
import { requireApiUser } from "@/lib/session";
import { expenseSchema, isoDate } from "@/lib/validations/budget";
import { createExpense } from "@/services/expenses";
import { translateFieldErrors } from "@/lib/field-errors";

// Дата необов'язкова: без неї витрата йде на "сьогодні" за київським часом,
// тож годинник і часовий пояс телефона не впливають на результат
const createSchema = expenseSchema.extend({ date: isoDate.optional() });

// Додати витрату: { categoryId, amount, date?, comment? }
export const POST = withApi(async (request: Request) => {
  const user = await requireApiUser();
  const body: unknown = await request.json().catch(() => null);
  const parsed = createSchema.safeParse(body);

  if (!parsed.success) {
    return apiError(
      400,
      "validation",
      await translateFieldErrors(parsed.error, getApiLocale(request).locale),
    );
  }

  const result = await createExpense(user, {
    ...parsed.data,
    date: parsed.data.date ?? getTodayIso(),
  });

  return expenseResponse(result, 201);
});
