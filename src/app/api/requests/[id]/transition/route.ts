import { AppError } from "@/domain/errors";
import { transitionSchema } from "@/domain/schemas";
import { errorResponse, handle, json, requireActor } from "@/server/http";
import { transitionRequest } from "@/server/requestService";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const actor = requireActor(request);
    const { id } = await context.params;
    const payload = await request.json().catch(() => {
      throw new AppError("VALIDATION_ERROR", "Request body must be valid JSON.");
    });
    const { action } = transitionSchema.parse(payload);
    return json({ data: transitionRequest(id, action, actor) });
  } catch (error) {
    return errorResponse(error);
  }
}
