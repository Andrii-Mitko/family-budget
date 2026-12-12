import { withApi } from "@/lib/api";
import {
  parseBody,
  parseRouteId,
  settingsResponse,
  type IdRouteContext,
} from "@/lib/api-settings";
import { requireApiOwner } from "@/lib/session";
import { memberRoleSchema } from "@/lib/validations/budget";
import { setMemberRole } from "@/services/settings";

const roleSchema = memberRoleSchema.omit({ id: true });

// Зробити керуючим або забрати права: { role: "admin" | "member" }
export const PATCH = withApi(
  async (request: Request, context: IdRouteContext) => {
    const owner = await requireApiOwner();
    const id = await parseRouteId(context);
    const data = await parseBody(request, roleSchema);

    if (data instanceof Response) {
      return data;
    }

    return settingsResponse(await setMemberRole(owner, id, data.role));
  },
);
