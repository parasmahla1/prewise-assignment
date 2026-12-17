import { z } from "zod";
import { REQUEST_STATUSES } from "@/domain/request";
import { ROLES } from "@/domain/user";

export const TITLE_MAX = 120;
export const DESCRIPTION_MAX = 2000;

export const createRequestSchema = z.object({
  title: z
    .string({ error: "Title is required." })
    .trim()
    .min(3, "Title must be at least 3 characters.")
    .max(TITLE_MAX, `Title must be at most ${TITLE_MAX} characters.`),
  description: z
    .string({ error: "Description is required." })
    .trim()
    .min(10, "Description must be at least 10 characters.")
    .max(DESCRIPTION_MAX, `Description must be at most ${DESCRIPTION_MAX} characters.`),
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
export type ListRequestsQuery = z.infer<typeof listRequestsQuerySchema>;
