import { describe, expect, it } from "vitest";
import { AppError } from "../errors";
import type { RequestStatus } from "../request";
import type { User } from "../user";
import {
  availableActions,
  TRANSITIONS,
  validateTransition,
  type TransitionAction,
} from "../workflow";
import { REQUEST_STATUSES } from "../request";

const creator: User = { id: "creator-1", name: "Alice", role: "Creator" };
const otherCreator: User = { id: "creator-2", name: "Carol", role: "Creator" };
const reviewer: User = { id: "reviewer-1", name: "Bob", role: "Reviewer" };

const RECORD = { createdBy: creator.id };

function attempt(status: RequestStatus, action: TransitionAction, actor: User) {
  const result = validateTransition({ status, ...RECORD }, action, actor);
  return result.ok ? "OK" : result.error.code;
}

describe("validateTransition", () => {
  it("allows a creator to submit their own draft", () => {
    const result = validateTransition({ status: "Draft", ...RECORD }, "submit", creator);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.rule.to).toBe("Submitted");
  });

  it("allows a creator to cancel their own draft", () => {
    const result = validateTransition({ status: "Draft", ...RECORD }, "cancel", creator);
    expect(result.ok).toBe(true);
  });

  it("allows a creator to cancel a submitted request before approval", () => {
    expect(attempt("Submitted", "cancel", creator)).toBe("OK");
  });

  it("allows a creator to cancel a rejected request", () => {
    expect(attempt("Rejected", "cancel", creator)).toBe("OK");
  });

  it("blocks cancelling an approved request", () => {
    expect(attempt("Approved", "cancel", creator)).toBe("INVALID_TRANSITION");
  });

  it("blocks cancelling a cancelled request", () => {
    expect(attempt("Cancelled", "cancel", creator)).toBe("INVALID_TRANSITION");
  });

  it("blocks a reviewer from creating/submitting/cancelling", () => {
    expect(attempt("Draft", "submit", reviewer)).toBe("FORBIDDEN");
    expect(attempt("Submitted", "cancel", reviewer)).toBe("FORBIDDEN");
  });

  it("blocks a creator from approving or rejecting", () => {
    expect(attempt("Submitted", "approve", creator)).toBe("FORBIDDEN");
    expect(attempt("Submitted", "reject", creator)).toBe("FORBIDDEN");
  });

  it("only allows approval/rejection from Submitted", () => {
    for (const status of ["Draft", "Approved", "Rejected", "Cancelled"] as RequestStatus[]) {
      expect(attempt(status, "approve", reviewer)).toBe("INVALID_TRANSITION");
      expect(attempt(status, "reject", reviewer)).toBe("INVALID_TRANSITION");
    }
    expect(attempt("Submitted", "approve", reviewer)).toBe("OK");
    expect(attempt("Submitted", "reject", reviewer)).toBe("OK");
  });

  it("blocks a creator from acting on another creator's request", () => {
    expect(attempt("Draft", "submit", otherCreator)).toBe("FORBIDDEN");
    expect(attempt("Draft", "cancel", otherCreator)).toBe("FORBIDDEN");
    expect(attempt("Submitted", "cancel", otherCreator)).toBe("FORBIDDEN");
  });

  it("blocks submitting anything other than a draft", () => {
    for (const status of ["Submitted", "Approved", "Rejected", "Cancelled"] as RequestStatus[]) {
      expect(attempt(status, "submit", creator)).toBe("INVALID_TRANSITION");
    }
  });

  it("returns a structured AppError with allowed actions for invalid transitions", () => {
    const result = validateTransition({ status: "Approved", ...RECORD }, "cancel", creator);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBeInstanceOf(AppError);
      expect(result.error.code).toBe("INVALID_TRANSITION");
      expect(result.error.status).toBe(409);
      expect(result.error.details?.[0]?.message).toContain("final state");
    }
  });
});

describe("TRANSITIONS table", () => {
  it("declares rules for every status and only valid targets", () => {
    for (const status of REQUEST_STATUSES) {
      expect(TRANSITIONS[status]).toBeDefined();
      const actions = TRANSITIONS[status].map((rule) => rule.action);
      expect(new Set(actions).size).toBe(actions.length);
      for (const rule of TRANSITIONS[status]) {
        expect(REQUEST_STATUSES).toContain(rule.to);
        expect(rule.roles.length).toBeGreaterThan(0);
      }
    }
  });

  it("has no transitions out of final states", () => {
    expect(TRANSITIONS.Approved).toEqual([]);
    expect(TRANSITIONS.Cancelled).toEqual([]);
  });
});

describe("availableActions", () => {
  it("mirrors role, ownership, and status rules", () => {
    expect(availableActions({ status: "Draft", ...RECORD }, creator)).toEqual([
      "submit",
      "cancel",
    ]);
    expect(availableActions({ status: "Draft", ...RECORD }, otherCreator)).toEqual([]);
    expect(availableActions({ status: "Draft", ...RECORD }, reviewer)).toEqual([]);
    expect(availableActions({ status: "Submitted", ...RECORD }, reviewer)).toEqual([
      "approve",
      "reject",
    ]);
    expect(availableActions({ status: "Submitted", ...RECORD }, creator)).toEqual(["cancel"]);
    expect(availableActions({ status: "Approved", ...RECORD }, reviewer)).toEqual([]);
    expect(availableActions({ status: "Rejected", ...RECORD }, creator)).toEqual(["cancel"]);
  });
});
