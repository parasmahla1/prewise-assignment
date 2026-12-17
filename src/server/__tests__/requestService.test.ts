import { beforeEach, describe, expect, it } from "vitest";
import { AppError } from "@/domain/errors";
import {
  createRequest,
  getRequest,
  listRequests,
  transitionRequest,
} from "../requestService";
import { resetStore, store } from "../store";

const creator = { id: "creator-1", name: "Alice", role: "Creator" as const };
const reviewer = { id: "reviewer-1", name: "Bob", role: "Reviewer" as const };
const input = { title: "New laptops", description: "Replace aging hardware for the team." };

beforeEach(() => {
  resetStore();
});

describe("requestService", () => {
  it("creates drafts owned by the acting creator", () => {
    const created = createRequest(input, creator);
    expect(created).toMatchObject({
      title: input.title,
      description: input.description,
      status: "Draft",
      createdBy: creator.id,
    });
    expect(created.id).toBe("REQ-1");
    expect(getRequest(created.id)).toEqual(created);
  });

  it("rejects creation by a reviewer", () => {
    expect(() => createRequest(input, reviewer)).toThrowError(AppError);
    expect(store.requests.size).toBe(0);
  });

  it("walks a request through submit and approve", () => {
    const created = createRequest(input, creator);
    const submitted = transitionRequest(created.id, "submit", creator);
    expect(submitted.status).toBe("Submitted");

    const approved = transitionRequest(created.id, "approve", reviewer);
    expect(approved.status).toBe("Approved");
    expect(getRequest(created.id).status).toBe("Approved");
  });

  it("supports reject and cancel branches", () => {
    const rejected = createRequest(input, creator);
    transitionRequest(rejected.id, "submit", creator);
    expect(transitionRequest(rejected.id, "reject", reviewer).status).toBe("Rejected");
    expect(transitionRequest(rejected.id, "cancel", creator).status).toBe("Cancelled");
  });

  it("does not mutate state when a transition is rejected", () => {
    const created = createRequest(input, creator);
    transitionRequest(created.id, "submit", creator);

    expect(() =>
      transitionRequest(created.id, "cancel", {
        id: "creator-2",
        name: "Carol",
        role: "Creator",
      }),
    ).toThrowError(/creator of this request/i);
    expect(() => transitionRequest(created.id, "cancel", reviewer)).toThrowError(
      /cannot cancel/i,
    );
    expect(getRequest(created.id).status).toBe("Submitted");
  });

  it("returns NOT_FOUND for unknown ids", () => {
    try {
      getRequest("REQ-404");
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(AppError);
      expect((error as AppError).code).toBe("NOT_FOUND");
    }
  });

  it("filters listings by status, creator, and creator role", () => {
    const first = createRequest(input, creator);
    const second = createRequest(
      { title: "Team offsite", description: "Plan the quarterly offsite." },
      { id: "creator-2", name: "Carol", role: "Creator" },
    );
    transitionRequest(second.id, "submit", {
      id: "creator-2",
      name: "Carol",
      role: "Creator",
    });

    expect(listRequests()).toHaveLength(2);
    expect(listRequests({ status: "Draft" }).map((r) => r.id)).toEqual([first.id]);
    expect(listRequests({ createdBy: creator.id }).map((r) => r.id)).toEqual([first.id]);
    expect(listRequests({ role: "Creator", status: "Submitted" }).map((r) => r.id)).toEqual([
      second.id,
    ]);
  });
});
