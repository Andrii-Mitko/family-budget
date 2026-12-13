import { withApi } from "@/lib/api";
import { parseBody, settingsResponse } from "@/lib/api-settings";
import { requireApiAdmin } from "@/lib/session";
import { groupSchema } from "@/lib/validations/budget";
import { addGroup } from "@/services/categories";

// Новий розділ: { name, icon? }
export const POST = withApi(async (request: Request) => {
  const admin = await requireApiAdmin();
  const data = await parseBody(request, groupSchema);

  if (data instanceof Response) {
    return data;
  }

  return settingsResponse(await addGroup(admin, data), 201);
});
