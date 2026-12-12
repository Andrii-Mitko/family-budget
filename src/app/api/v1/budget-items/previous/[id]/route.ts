import { withApi } from "@/lib/api";
import {
  parseBody,
  parseRouteId,
  settingsResponse,
  type IdRouteContext,
} from "@/lib/api-settings";
import { requireApiOwner } from "@/lib/session";
import { budgetItemUpdateSchema } from "@/lib/validations/budget";
import { updatePreviousItem } from "@/services/settings";

const updateSchema = budgetItemUpdateSchema.omit({ id: true });

// Виправити постійну статтю минулого місяця: { title, amount }.
// Залишок, перенесений у поточний місяць, перерахується сам
export const PATCH = withApi(
  async (request: Request, context: IdRouteContext) => {
    const owner = await requireApiOwner();
    const id = await parseRouteId(context);
    const data = await parseBody(request, updateSchema);

    if (data instanceof Response) {
      return data;
    }

    return settingsResponse(await updatePreviousItem(owner, id, data));
  },
);
