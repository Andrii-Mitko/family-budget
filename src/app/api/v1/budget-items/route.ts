import { withApi } from "@/lib/api";
import { parseBody, settingsResponse } from "@/lib/api-settings";
import { requireApiOwner } from "@/lib/session";
import { budgetItemSchema } from "@/lib/validations/budget";
import { addBudgetItem } from "@/services/settings";

// Додати постійний дохід чи витрату: { type: "income" | "fixed", title, amount }
export const POST = withApi(async (request: Request) => {
  const owner = await requireApiOwner();
  const data = await parseBody(request, budgetItemSchema);

  if (data instanceof Response) {
    return data;
  }

  const { type, title, amount } = data;

  return settingsResponse(
    await addBudgetItem(owner, type, { title, amount }),
    201,
  );
});
