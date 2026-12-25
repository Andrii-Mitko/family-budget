import { withApi } from "@/lib/api";
import {
  parseBody,
  parseRouteId,
  settingsResponse,
  type IdRouteContext,
} from "@/lib/api-settings";
import { requireApiOwner } from "@/lib/session";
import { budgetItemPaidSchema } from "@/lib/validations/budget";
import { setBudgetItemPaid } from "@/services/settings";

// Позначити статтю сплаченою за поточний місяць чи зняти позначку: { paid }
export const PATCH = withApi(
  async (request: Request, context: IdRouteContext) => {
    const owner = await requireApiOwner();
    const id = await parseRouteId(context);
    const data = await parseBody(request, budgetItemPaidSchema);

    if (data instanceof Response) {
      return data;
    }

    return settingsResponse(await setBudgetItemPaid(owner, id, data.paid));
  },
);
