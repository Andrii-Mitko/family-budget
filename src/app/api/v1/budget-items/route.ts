import { getApiLocale, withApi } from "@/lib/api";
import { parseBody, settingsResponse } from "@/lib/api-settings";
import { requireApiOwner } from "@/lib/session";
import { budgetItemSchema } from "@/lib/validations/budget";
import { addBudgetItem } from "@/services/settings";

// Додати постійний дохід чи витрату: { type: "income" | "fixed", title, amount },
// за бажанням { day, remindApp, remindEmail }
export const POST = withApi(async (request: Request) => {
  const owner = await requireApiOwner();
  const data = await parseBody(request, budgetItemSchema);

  if (data instanceof Response) {
    return data;
  }

  const { type, ...item } = data;
  const { locale } = getApiLocale(request);

  return settingsResponse(
    await addBudgetItem(owner, type, { ...item, locale }),
    201,
  );
});
