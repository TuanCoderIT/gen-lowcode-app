export type UserRole = "admin" | "editor" | "viewer";

export interface AuthCheckResult {
  authorized: boolean;
  role?: import("@prisma/client").AppRole;
  userId?: string;
  userName?: string;
  error?: string;
}

