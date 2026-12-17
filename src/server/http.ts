import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError, type ErrorBody, type ErrorDetail } from "@/domain/errors";
import type { User } from "@/domain/user";
import { getUser } from "./requestService";

export const USER_HEADER = "x-user-id";

export function json<T>(body: T, status = 200): NextResponse {
  return NextResponse.json(body, { status });
}

export function errorResponse(error: unknown): NextResponse<ErrorBody> {
  if (error instanceof AppError) {
    return NextResponse.json(error.toBody(), { status: error.status });
  }

  if (error instanceof ZodError) {
    const details: ErrorDetail[] = error.issues.map((issue) => ({
      path: issue.path.join(".") || "(root)",
      message: issue.message,
    }));
    const appError = new AppError("VALIDATION_ERROR", "Invalid request payload.", details);
    return NextResponse.json(appError.toBody(), { status: appError.status });
  }

  console.error("Unhandled API error:", error);
  const fallback = new AppError("INTERNAL_ERROR", "An unexpected error occurred.");
  return NextResponse.json(fallback.toBody(), { status: fallback.status });
}

/** Identity is resolved server-side from a seeded user table, never from a client-supplied role. */
export function requireActor(request: Request): User {
  const userId = request.headers.get(USER_HEADER)?.trim();
  if (!userId) {
    throw new AppError(
      "UNAUTHENTICATED",
      `Missing "${USER_HEADER}" header. Send the id of the acting user.`,
    );
  }
  return getUser(userId);
}

export async function handle<T>(fn: () => Promise<T> | T): Promise<NextResponse> {
  try {
    return json(await fn());
  } catch (error) {
    return errorResponse(error);
  }
}
