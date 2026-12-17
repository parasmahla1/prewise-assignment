import { handle } from "@/server/http";
import { listUsers } from "@/server/requestService";

export async function GET() {
  return handle(() => ({ data: listUsers() }));
}
