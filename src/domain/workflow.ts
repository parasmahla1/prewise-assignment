import { AppError } from "./errors";
import type { RequestRecord, RequestStatus } from "./request";
import type { Role, User } from "./user";

export type TransitionAction = "submit" | "approve" | "reject" | "cancel";

export interface TransitionRule {
  action: TransitionAction;
  to: RequestStatus;
  roles: readonly Role[];
  requiresOwnership: boolean;
}

/**
 * Single source of truth for the workflow. Any edge not present here is
 * rejected, so a newly added status cannot silently gain transitions.
 */
export const TRANSITIONS: Readonly<
  Record<RequestStatus, readonly TransitionRule[]>
> = {
  Draft: [
    { action: "submit", to: "Submitted", roles: ["Creator"], requiresOwnership: true },
    { action: "cancel", to: "Cancelled", roles: ["Creator"], requiresOwnership: true },
  ],
  Submitted: [
    { action: "approve", to: "Approved", roles: ["Reviewer"], requiresOwnership: false },
    { action: "reject", to: "Rejected", roles: ["Reviewer"], requiresOwnership: false },
    { action: "cancel", to: "Cancelled", roles: ["Creator"], requiresOwnership: true },
  ],
  // Rejected is not Approved, so the Creator may still cancel it.
  Rejected: [
    { action: "cancel", to: "Cancelled", roles: ["Creator"], requiresOwnership: true },
  ],
  Approved: [],
  Cancelled: [],
};

export const ACTION_TO_STATUS: Readonly<Record<TransitionAction, RequestStatus>> = {
  submit: "Submitted",
  approve: "Approved",
  reject: "Rejected",
  cancel: "Cancelled",
};

export type TransitionResult =
  | { ok: true; rule: TransitionRule }
  | { ok: false; error: AppError };

function describe(status: RequestStatus): string {
  return status;
}

export function findRule(
  from: RequestStatus,
  action: TransitionAction,
): TransitionRule | undefined {
  return TRANSITIONS[from]?.find((rule) => rule.action === action);
}

/**
 * Validates a status change for a given actor. Role and ownership checks are
 * intentionally separate from the edge check so the API can return a precise
 * error code for each failure mode.
 */
export function validateTransition(
  request: Pick<RequestRecord, "status" | "createdBy">,
  action: TransitionAction,
  actor: User,
): TransitionResult {
  const rule = findRule(request.status, action);

  if (!rule) {
    const allowed = TRANSITIONS[request.status]
      .map((candidate) => candidate.action)
      .join(", ");
    return {
      ok: false,
      error: new AppError(
        "INVALID_TRANSITION",
        `Cannot ${action} a request in "${describe(request.status)}" status.`,
        allowed
          ? [{ path: "status", message: `Allowed actions: ${allowed}.` }]
          : [{ path: "status", message: "This request is in a final state." }],
      ),
    };
  }

  if (!rule.roles.includes(actor.role)) {
    return {
      ok: false,
      error: new AppError(
        "FORBIDDEN",
        `Role "${actor.role}" cannot ${action} a request.`,
      ),
    };
  }

  if (rule.requiresOwnership && request.createdBy !== actor.id) {
    return {
      ok: false,
      error: new AppError(
        "FORBIDDEN",
        "Only the creator of this request can perform this action.",
      ),
    };
  }

  return { ok: true, rule };
}

export function availableActions(
  request: Pick<RequestRecord, "status" | "createdBy">,
  actor: User,
): TransitionAction[] {
  return (TRANSITIONS[request.status] ?? [])
    .filter(
      (rule) =>
        rule.roles.includes(actor.role) &&
        (!rule.requiresOwnership || request.createdBy === actor.id),
    )
    .map((rule) => rule.action);
}
