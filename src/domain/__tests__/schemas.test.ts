import { describe, expect, it } from "vitest";
import { createRequestSchema, listRequestsQuerySchema } from "../schemas";

describe("createRequestSchema", () => {
  it("trims and accepts a valid payload", () => {
    const parsed = createRequestSchema.parse({
      title: "  Buy laptops  ",
      description: "  Replace aging hardware for the team.  ",
    });
    expect(parsed).toEqual({
      title: "Buy laptops",
      description: "Replace aging hardware for the team.",
    });
  });

  it("rejects missing fields", () => {
    const result = createRequestSchema.safeParse({});
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.map((issue) => issue.path.join("."))).toEqual([
        "title",
        "description",
      ]);
    }
  });

  it("rejects whitespace-only values after trimming", () => {
    const result = createRequestSchema.safeParse({ title: "   ", description: "   " });
    expect(result.success).toBe(false);
  });

  it("enforces length limits", () => {
    expect(
      createRequestSchema.safeParse({ title: "ab", description: "short" }).success,
    ).toBe(false);
    expect(
      createRequestSchema.safeParse({ title: "a".repeat(121), description: "long enough text" })
        .success,
    ).toBe(false);
    expect(
      createRequestSchema.safeParse({
        title: "Valid title",
        description: "d".repeat(2001),
      }).success,
    ).toBe(false);
  });

  it("rejects non-string values", () => {
    expect(
      createRequestSchema.safeParse({ title: 42, description: ["a"] }).success,
    ).toBe(false);
  });
});

describe("listRequestsQuerySchema", () => {
  it("accepts known filters and ignores unknown keys", () => {
    expect(
      listRequestsQuerySchema.parse({ status: "Draft", createdBy: "creator-1", role: "Creator" }),
    ).toEqual({ status: "Draft", createdBy: "creator-1", role: "Creator" });
  });

  it("rejects unknown statuses", () => {
    expect(listRequestsQuerySchema.safeParse({ status: "Pending" }).success).toBe(false);
  });
});
