import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, apiError, withApi, getApiLocale } from "@/lib/api";
import { requireApiUser } from "@/lib/session";
import { objectIdSchema } from "@/lib/validations/budget";
import { reviewMember, type MemberErrorCode } from "@/services/members";
import { translateFieldErrors } from "@/lib/field-errors";

type RouteContext = { params: Promise<{ id: string }> };

const STATUS_BY_CODE: Record<MemberErrorCode, number> = {
  forbidden: 403,
  memberNotFound: 404,
};

const reviewSchema = z.object({
  status: z.enum(["active", "rejected"]),
});

// Прийняти чи відхилити заявку: { status: "active" | "rejected" }
export const PATCH = withApi(
  async (request: Request, context: RouteContext) => {
    const user = await requireApiUser();
    const id = objectIdSchema.safeParse((await context.params).id);

    if (!id.success) {
      throw new ApiError(404, "memberNotFound");
    }

    const body: unknown = await request.json().catch(() => null);
    const parsed = reviewSchema.safeParse(body);

    if (!parsed.success) {
      return apiError(
        400,
        "validation",
        await translateFieldErrors(parsed.error, getApiLocale(request).locale),
      );
    }

    const result = await reviewMember(user, id.data, parsed.data.status);

    if (!result.ok) {
      return apiError(STATUS_BY_CODE[result.code], result.code);
    }

    return NextResponse.json({ id: result.id });
  },
);
