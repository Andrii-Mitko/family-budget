import { withApi } from "@/lib/api";
import {
  parseRouteId,
  settingsResponse,
  type IdRouteContext,
} from "@/lib/api-settings";
import { requireApiAdmin } from "@/lib/session";
import { restoreCategory } from "@/services/categories";

// Повернути приховану категорію (і її розділ, якщо він теж прихований)
export const POST = withApi(
  async (_request: Request, context: IdRouteContext) => {
    const admin = await requireApiAdmin();
    const id = await parseRouteId(context);

    return settingsResponse(await restoreCategory(admin, id));
  },
);
