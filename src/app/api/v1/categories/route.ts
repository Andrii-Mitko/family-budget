import { withApi } from "@/lib/api";
import { parseBody, settingsResponse } from "@/lib/api-settings";
import { requireApiAdmin } from "@/lib/session";
import { categorySchema } from "@/lib/validations/budget";
import { addCategory } from "@/services/categories";

// Нова категорія в розділі: { groupId, name }
export const POST = withApi(async (request: Request) => {
  const admin = await requireApiAdmin();
  const data = await parseBody(request, categorySchema);

  if (data instanceof Response) {
    return data;
  }

  return settingsResponse(await addCategory(admin, data), 201);
});
