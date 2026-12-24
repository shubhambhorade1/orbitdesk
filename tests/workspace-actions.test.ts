import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const tx = {
    invitation: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
    membership: { upsert: vi.fn(), update: vi.fn(), delete: vi.fn() },
    auditLog: { create: vi.fn() },
    issue: { updateMany: vi.fn() },
  };
  return {
    tx,
    invitationFindUnique: vi.fn(),
    membershipFindFirst: vi.fn(),
    requireUser: vi.fn(),
    requireWorkspace: vi.fn(),
    updateTag: vi.fn(),
    redirect: vi.fn((path: string): never => { throw new Error(`REDIRECT:${path}`); }),
    transaction: vi.fn(async (callback: (value: Record<string, unknown>) => unknown) => callback(tx as unknown as Record<string, unknown>)),
  };
});

vi.mock("server-only", () => ({}));
vi.mock("@/lib/dal", () => ({ requireUser: mocks.requireUser, requireWorkspace: mocks.requireWorkspace }));
vi.mock("@/lib/prisma", () => ({ prisma: { invitation: { findUnique: mocks.invitationFindUnique }, membership: { findFirst: mocks.membershipFindFirst }, $transaction: mocks.transaction } }));
vi.mock("@/lib/security", () => ({ sha256: vi.fn(() => "token-hash"), randomToken: vi.fn(() => "unused-token") }));
vi.mock("next/cache", () => ({ updateTag: mocks.updateTag }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));

import { acceptInvitationAction, changeMemberRoleAction, removeMemberAction } from "@/actions/workspaces";

describe("workspace server actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.tx.invitation.updateMany.mockResolvedValue({ count: 1 });
    mocks.transaction.mockImplementation(async (callback) => callback(mocks.tx as unknown as Record<string, unknown>));
  });

  it("keeps an existing member's role when they accept a different-role invite", async () => {
    mocks.requireUser.mockResolvedValue({ id: "user_1", email: "person@example.com" });
    mocks.invitationFindUnique.mockResolvedValue({ id: "invite_1", workspaceId: "ws_1", email: "person@example.com", role: "ADMIN", acceptedAt: null, revokedAt: null, expiresAt: new Date(Date.now() + 60_000), workspace: { slug: "acme" } });
    await expect(acceptInvitationAction("a".repeat(40))).rejects.toThrow("REDIRECT:/app/acme");
    expect(mocks.tx.membership.upsert).toHaveBeenCalledWith({ where: { workspaceId_userId: { workspaceId: "ws_1", userId: "user_1" } }, create: { workspaceId: "ws_1", userId: "user_1", role: "ADMIN" }, update: {} });
  });

  it("limits member role changes to the owner and records the change", async () => {
    mocks.requireWorkspace.mockResolvedValue({ user: { id: "owner_1" }, membership: { role: "OWNER" }, workspace: { id: "ws_1" } });
    mocks.membershipFindFirst.mockResolvedValue({ id: "membership_1", userId: "member_1", role: "MEMBER" });
    const form = new FormData();
    form.set("workspaceSlug", "acme"); form.set("membershipId", "membership_1"); form.set("role", "ADMIN");
    await changeMemberRoleAction(form);
    expect(mocks.requireWorkspace).toHaveBeenCalledWith("acme", ["OWNER"]);
    expect(mocks.tx.membership.update).toHaveBeenCalledWith({ where: { id: "membership_1" }, data: { role: "ADMIN" } });
    expect(mocks.tx.auditLog.create).toHaveBeenCalled();
  });

  it("does not let an admin remove another admin", async () => {
    mocks.requireWorkspace.mockResolvedValue({ user: { id: "admin_1" }, membership: { role: "ADMIN" }, workspace: { id: "ws_1" } });
    mocks.membershipFindFirst.mockResolvedValue({ id: "membership_2", userId: "admin_2", role: "ADMIN" });
    const form = new FormData();
    form.set("workspaceSlug", "acme"); form.set("membershipId", "membership_2");
    await removeMemberAction(form);
    expect(mocks.requireWorkspace).toHaveBeenCalledWith("acme", ["OWNER", "ADMIN"]);
    expect(mocks.tx.membership.delete).not.toHaveBeenCalled();
    expect(mocks.transaction).not.toHaveBeenCalled();
  });
});
