import type { RequestRecord } from "@/domain/request";
import type { User } from "@/domain/user";

/**
 * Module-scoped in-memory state. Next.js keeps route handlers in the same
 * server process during `next dev`/`next start`, so a singleton stored on
 * globalThis survives hot reloads and stays shared across API routes.
 */
export interface Store {
  users: Map<string, User>;
  requests: Map<string, RequestRecord>;
  nextRequestNumber: number;
}

const globalForStore = globalThis as unknown as { __requestWorkflowStore?: Store };

const SEED_USERS: User[] = [
  { id: "creator-1", name: "Alice", role: "Creator" },
  { id: "creator-2", name: "Carol", role: "Creator" },
  { id: "reviewer-1", name: "Bob", role: "Reviewer" },
];

function createStore(): Store {
  return {
    users: new Map(SEED_USERS.map((user) => [user.id, user])),
    requests: new Map(),
    nextRequestNumber: 1,
  };
}

export const store: Store = (globalForStore.__requestWorkflowStore ??= createStore());

export function resetStore(): void {
  const fresh = createStore();
  store.users = fresh.users;
  store.requests = fresh.requests;
  store.nextRequestNumber = fresh.nextRequestNumber;
}

export function nextRequestId(): string {
  const id = `REQ-${store.nextRequestNumber}`;
  store.nextRequestNumber += 1;
  return id;
}
