import { AppError } from "@/domain/errors";
import { createRequestSchema, listRequestsQuerySchema } from "@/domain/schemas";
import { errorResponse, handle, json, requireActor } from "@/server/http";
import { createRequest, listRequests } from "@/server/requestService";

export async function GET(request: Request) {
  return handle(() => {
    const url = new URL(request.url);
    const query = listRequestsQuerySchema.parse(
      Object.fromEntries(
        [...url.searchParams.entries()].filter(([, value]) => value !== ""),
      ),
    );
    return { data: listRequests(query) };
  });
}

export async function POST(request: Request) {
  try {
    const actor = requireActor(request);
    const payload = await request.json().catch(() => {
      throw new AppError("VALIDATION_ERROR", "Request body must be valid JSON.");
    });
    const input = createRequestSchema.parse(payload);
    return json({ data: createRequest(input, actor) }, 201);
  } catch (error) {
    return errorResponse(error);
  }
}
