import { z } from "zod";
import { REQUEST_STATUSES } from "@/domain/request";
import { ROLES } from "@/domain/user";

export const createRequestSchema = z.object({
  title: z
    .string({ error: "Title is required." })
    .trim()
    .min(3, "Title must be at least 3 characters.")
    .max(120, "Title must be at most 120 characters."),
  description: z
    .string({ error: "Description is required." })
    .trim()
    .min(10, "Description must be at least 10 characters.")
    .max(2000, "Description must be at most 2000 characters."),
});

export const transitionSchema = z.object({
  action: z.enum(["submit", "approve", "reject", "cancel"], {
    error: "Action must be one of: submit, approve, reject, cancel.",
  }),
});

export const listRequestsQuerySchema = z.object({
  status: z.enum(REQUEST_STATUSES).optional(),
  createdBy: z.string().min(1).optional(),
  role: z.enum(ROLES).optional(),
});

export type CreateRequestInput = z.infer<typeof createRequestSchema>;
export type TransitionInput = z.infer<typeof transitionSchema>;
export type ListRequestsQuery = z.infer<typeof listRequestsQuerySchema>;
