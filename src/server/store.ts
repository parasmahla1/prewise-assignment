import type { RequestRecord } from "@/domain/request";
import type { User } from "@/domain/user";

/**
 * In-memory state stored on globalThis so every API route in the same server
 * process shares it, and `next dev` hot reloads do not wipe it.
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
