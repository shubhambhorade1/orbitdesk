import type { WorkspaceRole } from "@/generated/prisma/client";

export function roleAllowed(role: WorkspaceRole, allowed: readonly WorkspaceRole[]) {
  return allowed.includes(role);
}
