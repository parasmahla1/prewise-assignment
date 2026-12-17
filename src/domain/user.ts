export const ROLES = ["Creator", "Reviewer"] as const;

export type Role = (typeof ROLES)[number];

export interface User {
  id: string;
  name: string;
  role: Role;
}
