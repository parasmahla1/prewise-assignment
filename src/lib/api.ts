import type { RequestRecord, RequestStatus } from "@/domain/request";
import type { User } from "@/domain/user";
import type { TransitionAction } from "@/domain/workflow";

export const USER_STORAGE_KEY = "request-workflow:userId";

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: { path: string; message: string }[];
  };
}

export class ApiError extends Error {
  readonly code: string;
  readonly details?: { path: string; message: string }[];

  constructor(body: ApiErrorBody) {
    super(body.error.message);
    this.name = "ApiError";
    this.code = body.error.code;
    this.details = body.error.details;
  }
}

async function request<T>(
  path: string,
  init: RequestInit & { userId?: string } = {},
): Promise<T> {
  const { userId, headers, ...rest } = init;
  const response = await fetch(path, {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      ...(userId ? { "x-user-id": userId } : {}),
      ...headers,
    },
  });

  const body = await response.json().catch(() => null);

  if (!response.ok) {
    if (body && typeof body === "object" && "error" in body) {
      throw new ApiError(body as ApiErrorBody);
    }
    throw new Error(`Request failed with status ${response.status}.`);
  }

  return body as T;
}

export async function fetchUsers(): Promise<User[]> {
  const { data } = await request<{ data: User[] }>("/api/users");
  return data;
}

export async function fetchRequests(filters: {
  status?: RequestStatus | "";
  createdBy?: string;
} = {}): Promise<RequestRecord[]> {
  const params = new URLSearchParams();
  if (filters.status) params.set("status", filters.status);
  if (filters.createdBy) params.set("createdBy", filters.createdBy);
  const query = params.size > 0 ? `?${params}` : "";
  const { data } = await request<{ data: RequestRecord[] }>(`/api/requests${query}`);
  return data;
}

export async function fetchRequest(id: string): Promise<RequestRecord> {
  const { data } = await request<{ data: RequestRecord }>(
    `/api/requests/${encodeURIComponent(id)}`,
  );
  return data;
}

export async function createRequest(
  input: { title: string; description: string },
  userId: string,
): Promise<RequestRecord> {
  const { data } = await request<{ data: RequestRecord }>("/api/requests", {
    method: "POST",
    userId,
    body: JSON.stringify(input),
  });
  return data;
}

export async function transitionRequest(
  id: string,
  action: TransitionAction,
  userId: string,
): Promise<RequestRecord> {
  const { data } = await request<{ data: RequestRecord }>(
    `/api/requests/${encodeURIComponent(id)}/transition`,
    { method: "POST", userId, body: JSON.stringify({ action }) },
  );
  return data;
}
