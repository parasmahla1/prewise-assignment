import { AppError } from "@/domain/errors";
import type { RequestRecord, RequestStatus } from "@/domain/request";
import type { CreateRequestInput, ListRequestsQuery } from "@/domain/schemas";
import type { User } from "@/domain/user";
import { validateTransition, type TransitionAction } from "@/domain/workflow";
import { nextRequestId, store } from "./store";

export function createRequest(input: CreateRequestInput, actor: User): RequestRecord {
  if (actor.role !== "Creator") {
    throw new AppError("FORBIDDEN", `Role "${actor.role}" cannot create requests.`);
  }

  const now = new Date().toISOString();
  const record: RequestRecord = {
    id: nextRequestId(),
    title: input.title,
    description: input.description,
    status: "Draft",
    createdBy: actor.id,
    createdAt: now,
    updatedAt: now,
  };

  store.requests.set(record.id, record);
  return record;
}

export function listRequests(query: ListRequestsQuery = {}): RequestRecord[] {
  return [...store.requests.values()]
    .filter((request) => !query.status || request.status === query.status)
    .filter((request) => !query.createdBy || request.createdBy === query.createdBy)
    .filter((request) => {
      if (!query.role) return true;
      return store.users.get(request.createdBy)?.role === query.role;
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getRequest(id: string): RequestRecord {
  const record = store.requests.get(id);
  if (!record) {
    throw new AppError("NOT_FOUND", `Request "${id}" was not found.`);
  }
  return record;
}

export function transitionRequest(
  id: string,
  action: TransitionAction,
  actor: User,
): RequestRecord {
  const record = getRequest(id);
  const result = validateTransition(record, action, actor);

  if (!result.ok) {
    throw result.error;
  }

  const updated: RequestRecord = {
    ...record,
    status: result.rule.to,
    updatedAt: new Date().toISOString(),
  };
  store.requests.set(id, updated);
  return updated;
}

export function listUsers(): User[] {
  return [...store.users.values()];
}

export function getUser(id: string): User {
  const user = store.users.get(id);
  if (!user) {
    throw new AppError("UNAUTHENTICATED", "Unknown user.");
  }
  return user;
}

export function countByStatus(): Record<RequestStatus, number> {
  const counts: Record<RequestStatus, number> = {
    Draft: 0,
    Submitted: 0,
    Approved: 0,
    Rejected: 0,
    Cancelled: 0,
  };
  for (const request of store.requests.values()) {
    counts[request.status] += 1;
  }
  return counts;
}
