import { withApi } from "@/lib/api";
import {
  parseBody,
  parseRouteId,
  settingsResponse,
  type IdRouteContext,
} from "@/lib/api-settings";
import { requireApiAdmin } from "@/lib/session";
import { groupSchema } from "@/lib/validations/budget";
import { removeGroup, updateGroup } from "@/services/categories";

// Змінити назву й іконку розділу: { name, icon? }
export const PATCH = withApi(
  async (request: Request, context: IdRouteContext) => {
    const admin = await requireApiAdmin();
    const id = await parseRouteId(context);
    const data = await parseBody(request, groupSchema);

    if (data instanceof Response) {
      return data;
    }

    return settingsResponse(await updateGroup(admin, id, data));
  },
);

// Видалити розділ; якщо за ним є витрати, він лише ховається (hidden: true)
export const DELETE = withApi(
  async (_request: Request, context: IdRouteContext) => {
    const admin = await requireApiAdmin();
    const id = await parseRouteId(context);

    return settingsResponse(await removeGroup(admin, id));
  },
);
