import "server-only";
import { prisma } from "@/lib/prisma";
import type { IssuePriority, IssueStatus } from "@/generated/prisma/client";
import { buildIssueKey } from "@/lib/issue-key";

export async function createIssue(input: { workspaceId: string; title: string; description?: string; status: IssueStatus; priority: IssuePriority; dueDate?: Date; reporterId: string; actorId?: string; assigneeId?: string }) {
  return prisma.$transaction(async (tx) => {
    const workspace = await tx.workspace.findUniqueOrThrow({ where: { id: input.workspaceId } });
    if (input.assigneeId && !(await tx.membership.findUnique({ where: { workspaceId_userId: { workspaceId: input.workspaceId, userId: input.assigneeId } } }))) return null;
    const sequence = await tx.issueSequence.upsert({ where: { workspaceId: input.workspaceId }, create: { workspaceId: input.workspaceId, value: 1 }, update: { value: { increment: 1 } } });
    const issue = await tx.issue.create({
      data: { workspaceId: input.workspaceId, title: input.title, description: input.description, status: input.status, priority: input.priority, dueDate: input.dueDate, reporterId: input.reporterId, assigneeId: input.assigneeId, key: buildIssueKey(workspace.slug, sequence.value) },
    });
    await tx.auditLog.create({ data: { workspaceId: input.workspaceId, actorId: input.actorId ?? null, action: "ISSUE_CREATED", entityType: "Issue", entityId: issue.id, metadata: { key: issue.key, title: issue.title, ...(input.actorId ? {} : { source: "api" }) } } });
    return issue;
  });
}

export async function applyWebhookIssueStatus(input: { workspaceId: string; issueId: string; status: IssueStatus }) {
  return prisma.$transaction(async (tx) => {
    const result = await tx.issue.updateMany({ where: { id: input.issueId, workspaceId: input.workspaceId }, data: { status: input.status } });
    if (!result.count) return false;
    const issue = await tx.issue.findFirstOrThrow({ where: { id: input.issueId, workspaceId: input.workspaceId } });
    await tx.auditLog.create({ data: { workspaceId: input.workspaceId, actorId: null, action: "ISSUE_UPDATED", entityType: "Issue", entityId: issue.id, metadata: { key: issue.key, status: issue.status, source: "webhook" } } });
    return true;
  });
}

export async function updateIssue(input: { workspaceId: string; issueId: string; actorId: string; title: string; description?: string; status: IssueStatus; priority: IssuePriority; dueDate?: Date; assigneeId?: string }) {
  return prisma.$transaction(async (tx) => {
    if (input.assigneeId && !(await tx.membership.findUnique({ where: { workspaceId_userId: { workspaceId: input.workspaceId, userId: input.assigneeId } } }))) return null;
    const result = await tx.issue.updateMany({
      where: { id: input.issueId, workspaceId: input.workspaceId },
      data: { title: input.title, description: input.description || null, status: input.status, priority: input.priority, assigneeId: input.assigneeId || null, dueDate: input.dueDate ?? null },
    });
    if (result.count !== 1) return null;
    const issue = await tx.issue.findFirstOrThrow({ where: { id: input.issueId, workspaceId: input.workspaceId } });
    await tx.auditLog.create({ data: { workspaceId: input.workspaceId, actorId: input.actorId, action: "ISSUE_UPDATED", entityType: "Issue", entityId: issue.id, metadata: { key: issue.key, status: issue.status } } });
    return issue;
  });
}

export async function setIssueStatus(input: { workspaceId: string; issueId: string; actorId: string; status: IssueStatus }) {
  return prisma.$transaction(async (tx) => {
    const result = await tx.issue.updateMany({ where: { id: input.issueId, workspaceId: input.workspaceId }, data: { status: input.status } });
    if (result.count !== 1) return false;
    await tx.auditLog.create({ data: { workspaceId: input.workspaceId, actorId: input.actorId, action: "ISSUE_UPDATED", entityType: "Issue", entityId: input.issueId, metadata: { status: input.status } } });
    return true;
  });
}

export async function deleteIssue(workspaceId: string, issueId: string, actorId: string) {
  return prisma.$transaction(async (tx) => {
    const issue = await tx.issue.findFirst({ where: { id: issueId, workspaceId } });
    if (!issue) return false;
    await tx.auditLog.create({ data: { workspaceId, actorId, action: "ISSUE_DELETED", entityType: "Issue", entityId: issue.id, metadata: { key: issue.key, title: issue.title } } });
    await tx.issue.delete({ where: { id: issue.id } });
    return true;
  });
}
