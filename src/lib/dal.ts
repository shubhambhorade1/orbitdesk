import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sha256 } from "@/lib/security";
import type { WorkspaceRole } from "@/generated/prisma/client";
import { roleAllowed } from "@/lib/roles";

export async function requireUser() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  return session.user;
}

export async function requireWorkspace(slug: string, roles?: WorkspaceRole[]) {
  const user = await requireUser();
  const membership = await prisma.membership.findFirst({
    where: { userId: user.id, workspace: { slug } },
    include: { workspace: true },
  });
  if (!membership || (roles && !roleAllowed(membership.role, roles))) redirect("/app");
  return { user, membership, workspace: membership.workspace };
}

export async function listUserWorkspaces(userId: string) {
  return prisma.membership.findMany({
    where: { userId },
    include: { workspace: true },
    orderBy: { createdAt: "asc" },
  });
}

export async function getWorkspaceSummary(workspaceId: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag(`workspace:${workspaceId}:issues`);
  const [total, statusCounts, recent, trend, memberCount] = await Promise.all([
    prisma.issue.count({ where: { workspaceId } }),
    prisma.issue.groupBy({ by: ["status"], where: { workspaceId }, _count: { _all: true } }),
    prisma.issue.findMany({ where: { workspaceId }, orderBy: { updatedAt: "desc" }, take: 5 }),
    prisma.issue.findMany({
      where: { workspaceId, createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } },
      select: { createdAt: true },
    }),
    prisma.membership.count({ where: { workspaceId } }),
  ]);
  const daily = Array.from({ length: 30 }, (_, index) => {
    const day = new Date();
    day.setDate(day.getDate() - (29 - index));
    const key = day.toISOString().slice(0, 10);
    return { date: key, label: day.toLocaleDateString("en-US", { month: "short", day: "numeric" }), count: trend.filter((item) => item.createdAt.toISOString().slice(0, 10) === key).length };
  });
  return { total, statusCounts, recent, daily, memberCount };
}

export async function getIssues(workspaceId: string, options: { query?: string; status?: string; page?: number; pageSize?: number; sort?: "updated" | "created" | "priority" | "title"; order?: "asc" | "desc" } = {}) {
  const { query, status, page = 1, pageSize = 10, sort = "updated", order = "desc" } = options;
  const sortField = { updated: "updatedAt", created: "createdAt", priority: "priority", title: "title" }[sort];
  const where = {
    workspaceId,
    ...(status && status !== "ALL" ? { status: status as "BACKLOG" | "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "DONE" } : {}),
    ...(query ? { OR: [{ title: { contains: query, mode: "insensitive" as const } }, { key: { contains: query, mode: "insensitive" as const } }] } : {}),
  };
  const [items, total] = await Promise.all([
    prisma.issue.findMany({ where, include: { assignee: { select: { name: true, email: true } } }, orderBy: { [sortField]: order }, skip: (page - 1) * pageSize, take: pageSize }),
    prisma.issue.count({ where }),
  ]);
  return { items, total, page, pageSize, pages: Math.max(1, Math.ceil(total / pageSize)) };
}

export async function getAuditLogs(workspaceId: string, page = 1, pageSize = 25) {
  const where = { workspaceId };
  const [items, total] = await Promise.all([
    prisma.auditLog.findMany({ where, include: { actor: { select: { id: true, name: true, email: true } } }, orderBy: { createdAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize }),
    prisma.auditLog.count({ where }),
  ]);
  return { items, total, page, pageSize, pages: Math.max(1, Math.ceil(total / pageSize)) };
}

export async function getIssue(workspaceId: string, issueId: string) {
  return prisma.issue.findFirst({ where: { id: issueId, workspaceId } });
}

export async function listWorkspaceMembers(workspaceId: string) {
  return prisma.membership.findMany({ where: { workspaceId }, include: { user: true }, orderBy: { createdAt: "asc" } });
}

export async function listWorkspaceInvitations(workspaceId: string) {
  return prisma.invitation.findMany({ where: { workspaceId, acceptedAt: null, revokedAt: null, expiresAt: { gt: new Date() } }, include: { invitedBy: { select: { name: true, email: true } } }, orderBy: { createdAt: "desc" } });
}

export async function listWorkspaceAssignees(workspaceId: string) {
  return prisma.membership.findMany({ where: { workspaceId }, include: { user: { select: { id: true, name: true, email: true } } }, orderBy: { createdAt: "asc" } });
}

export async function listApiKeys(workspaceId: string) {
  return prisma.apiKey.findMany({ where: { workspaceId }, orderBy: { createdAt: "desc" } });
}

export async function getInvitation(tokenHash: string) {
  return prisma.invitation.findUnique({ where: { tokenHash }, include: { workspace: true } });
}

export async function getWorkspaceIdBySlug(slug: string) {
  return prisma.workspace.findUnique({ where: { slug }, select: { id: true } });
}

export async function authorizeApiKey(request: Request, workspaceSlug: string) {
  const header = request.headers.get("authorization");
  const token = header?.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token || token.length < 32) return { error: "invalid" as const };
  const key = await prisma.apiKey.findUnique({ where: { keyHash: sha256(token) }, include: { workspace: true } });
  if (!key || key.revokedAt) return { error: "invalid" as const };
  if (key.workspace.slug !== workspaceSlug) return { error: "forbidden" as const };
  if (!key.lastUsedAt || key.lastUsedAt.getTime() <= Date.now() - 5 * 60_000) {
    await prisma.apiKey.updateMany({ where: { id: key.id, OR: [{ lastUsedAt: null }, { lastUsedAt: { lte: new Date(Date.now() - 5 * 60_000) } }] }, data: { lastUsedAt: new Date() } });
  }
  return { workspace: key.workspace, apiKeyId: key.id };
}
