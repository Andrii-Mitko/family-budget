import { withApi } from "@/lib/api";
import {
  parseRouteId,
  settingsResponse,
  type IdRouteContext,
} from "@/lib/api-settings";
import { requireApiAdmin } from "@/lib/session";
import { restoreGroup } from "@/services/categories";

// Повернути прихований розділ
export const POST = withApi(
  async (_request: Request, context: IdRouteContext) => {
    const admin = await requireApiAdmin();
    const id = await parseRouteId(context);

    return settingsResponse(await restoreGroup(admin, id));
  },
);
