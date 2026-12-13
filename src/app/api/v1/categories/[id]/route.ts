import { withApi } from "@/lib/api";
import {
  parseBody,
  parseRouteId,
  settingsResponse,
  type IdRouteContext,
} from "@/lib/api-settings";
import { requireApiAdmin } from "@/lib/session";
import { renameSchema } from "@/lib/validations/budget";
import { removeCategory, renameCategory } from "@/services/categories";

const renameBodySchema = renameSchema.omit({ id: true });

// Перейменувати категорію: { name }
export const PATCH = withApi(
  async (request: Request, context: IdRouteContext) => {
    const admin = await requireApiAdmin();
    const id = await parseRouteId(context);
    const data = await parseBody(request, renameBodySchema);

    if (data instanceof Response) {
      return data;
    }

    return settingsResponse(await renameCategory(admin, id, data.name));
  },
);

// Видалити категорію; якщо за нею є витрати, вона лише ховається (hidden: true)
export const DELETE = withApi(
  async (_request: Request, context: IdRouteContext) => {
    const admin = await requireApiAdmin();
    const id = await parseRouteId(context);

    return settingsResponse(await removeCategory(admin, id));
  },
);
