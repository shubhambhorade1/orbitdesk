import { randomUUID } from "node:crypto";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn((path: string): never => { throw new Error(`REDIRECT:${path}`); }) }));

import { prisma } from "@/lib/prisma";
import { getIssue, getIssues } from "@/lib/dal";
import { deleteIssue, updateIssue } from "@/lib/domain/issues";

const hasDatabase = Boolean(process.env.DATABASE_URL);

describe.skipIf(!hasDatabase)("tenant isolation against PostgreSQL", () => {
  it("does not read, update, or delete another workspace's issue", async () => {
    const suffix = randomUUID().slice(0, 8);
    const [ownerA, ownerB] = await Promise.all([
      prisma.user.create({ data: { email: `tenant-a-${suffix}@example.test` } }),
      prisma.user.create({ data: { email: `tenant-b-${suffix}@example.test` } }),
    ]);
    const [workspaceA, workspaceB] = await Promise.all([
      prisma.workspace.create({ data: { name: "Tenant A", slug: `tenant-a-${suffix}`, memberships: { create: { userId: ownerA.id, role: "OWNER" } } } }),
      prisma.workspace.create({ data: { name: "Tenant B", slug: `tenant-b-${suffix}`, memberships: { create: { userId: ownerB.id, role: "OWNER" } } } }),
    ]);
    const issueB = await prisma.issue.create({ data: { workspaceId: workspaceB.id, key: "TEN-001", title: "Private issue", reporterId: ownerB.id } });
    try {
      expect(await getIssue(workspaceA.id, issueB.id)).toBeNull();
      expect((await getIssues(workspaceA.id)).total).toBe(0);
      expect(await updateIssue({ workspaceId: workspaceA.id, issueId: issueB.id, actorId: ownerA.id, title: "Tampered", status: "TODO", priority: "MEDIUM" })).toBeNull();
      expect(await deleteIssue(workspaceA.id, issueB.id, ownerA.id)).toBe(false);
      expect((await prisma.issue.findUniqueOrThrow({ where: { id: issueB.id } })).title).toBe("Private issue");
    } finally {
      await prisma.workspace.deleteMany({ where: { id: { in: [workspaceA.id, workspaceB.id] } } });
      await prisma.user.deleteMany({ where: { id: { in: [ownerA.id, ownerB.id] } } });
    }
  });
});
