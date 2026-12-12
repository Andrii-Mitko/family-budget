import { withApi } from "@/lib/api";
import {
  parseBody,
  parseRouteId,
  settingsResponse,
  type IdRouteContext,
} from "@/lib/api-settings";
import { requireApiOwner } from "@/lib/session";
import { budgetItemUpdateSchema } from "@/lib/validations/budget";
import { deleteBudgetItem, updateBudgetItem } from "@/services/settings";

const updateSchema = budgetItemUpdateSchema.omit({ id: true });

// Змінити постійну статтю: { title, amount }
export const PATCH = withApi(
  async (request: Request, context: IdRouteContext) => {
    const owner = await requireApiOwner();
    const id = await parseRouteId(context);
    const data = await parseBody(request, updateSchema);

    if (data instanceof Response) {
      return data;
    }

    return settingsResponse(await updateBudgetItem(owner, id, data));
  },
);

// Видалити постійну статтю
export const DELETE = withApi(
  async (_request: Request, context: IdRouteContext) => {
    const owner = await requireApiOwner();
    const id = await parseRouteId(context);

    return settingsResponse(await deleteBudgetItem(owner, id));
  },
);
