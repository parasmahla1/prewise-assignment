import { handle } from "@/server/http";
import { getRequest } from "@/server/requestService";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    const { id } = await context.params;
    return { data: getRequest(id) };
  });
}
