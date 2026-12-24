"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser, requireWorkspace } from "@/lib/dal";
import { apiKeySchema, changeMemberRoleSchema, createWorkspaceSchema, fieldErrors, invitationTokenSchema, inviteSchema, membershipActionSchema, revokeApiKeySchema, revokeInvitationSchema, type ActionState } from "@/lib/validation";
import { randomToken, sha256 } from "@/lib/security";
import { rateLimit } from "@/lib/rate-limit";

function slugify(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export async function createWorkspaceAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = createWorkspaceSchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };
  const user = await requireUser();
  const base = slugify(parsed.data.name) || "workspace";
  const slug = `${base}-${randomToken(3).toLowerCase()}`;
  const workspace = await prisma.$transaction(async (tx) => {
    const created = await tx.workspace.create({ data: { name: parsed.data.name, slug, memberships: { create: { userId: user.id, role: "OWNER" } } } });
    await tx.auditLog.create({ data: { workspaceId: created.id, actorId: user.id, action: "WORKSPACE_CREATED", entityType: "Workspace", entityId: created.id, metadata: { name: parsed.data.name } } });
    return created;
  });
  redirect(`/app/${workspace.slug}`);
}

export async function inviteMemberAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = inviteSchema.safeParse({ email: formData.get("email"), role: formData.get("role") || "MEMBER" });
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };
  const slug = String(formData.get("workspaceSlug") ?? "");
  const { user, membership, workspace } = await requireWorkspace(slug, ["OWNER", "ADMIN"]);
  const invitationLimit = await rateLimit(`invite:${workspace.id}:${user.id}`, 10);
  if (!invitationLimit.allowed) return { ok: false, message: "Too many invitations. Please wait a minute and try again." };
  if (parsed.data.role === "ADMIN" && membership.role !== "OWNER") return { ok: false, message: "Only the workspace owner can invite an admin." };
  const existing = await prisma.membership.findFirst({ where: { workspaceId: workspace.id, user: { email: parsed.data.email } } });
  if (existing) return { ok: false, message: "That person is already a workspace member." };
  const rawToken = randomToken();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const invitation = await prisma.invitation.create({
    data: { workspaceId: workspace.id, email: parsed.data.email, role: parsed.data.role, invitedById: user.id, tokenHash: sha256(rawToken), expiresAt },
  });
  await prisma.auditLog.create({ data: { workspaceId: workspace.id, actorId: user.id, action: "MEMBER_INVITED", entityType: "Invitation", entityId: invitation.id, metadata: { email: parsed.data.email, role: parsed.data.role } } });
  const inviteUrl = `${process.env.INVITATION_BASE_URL ?? process.env.APP_URL ?? "http://localhost:3000"}/invite/${rawToken}`;
  if (process.env.RESEND_API_KEY && process.env.EMAIL_FROM) {
    const htmlEscape: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" };
    const safeWorkspaceName = workspace.name.replace(/[&<>"']/g, (character) => htmlEscape[character]);
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [parsed.data.email], subject: `Join ${workspace.name} on OrbitDesk`, html: `<p>You have been invited to join <strong>${safeWorkspaceName}</strong> as a ${parsed.data.role.toLowerCase()}.</p><p><a href="${inviteUrl}">Accept invitation</a></p><p>This link expires in 7 days.</p>` }),
    });
    if (!response.ok) return { ok: true, message: "Invitation saved. Email delivery failed; copy the invite link below.", data: { inviteUrl } };
    return { ok: true, message: `Invitation sent to ${parsed.data.email}.`, data: { inviteUrl } };
  }
  return { ok: true, message: "Invitation created. Share this single-use link with the invited teammate.", data: { inviteUrl } };
}

export async function acceptInvitationAction(token: string): Promise<ActionState> {
  const parsedToken = invitationTokenSchema.safeParse(token);
  if (!parsedToken.success) return { ok: false, message: "This invitation link is invalid." };
  const user = await requireUser();
  const invitation = await prisma.invitation.findUnique({ where: { tokenHash: sha256(parsedToken.data) }, include: { workspace: true } });
  if (!invitation || invitation.acceptedAt || invitation.revokedAt || invitation.expiresAt < new Date()) return { ok: false, message: "This invitation is invalid or has expired." };
  const email = user.email?.toLowerCase();
  if (!email || email !== invitation.email.toLowerCase()) return { ok: false, message: `Sign in with ${invitation.email} to accept this invitation.` };
  const accepted = await prisma.$transaction(async (tx) => {
    const updated = await tx.invitation.updateMany({ where: { id: invitation.id, acceptedAt: null, revokedAt: null, expiresAt: { gt: new Date() } }, data: { acceptedAt: new Date() } });
    if (updated.count !== 1) return false;
    await tx.membership.upsert({ where: { workspaceId_userId: { workspaceId: invitation.workspaceId, userId: user.id } }, create: { workspaceId: invitation.workspaceId, userId: user.id, role: invitation.role }, update: {} });
    await tx.auditLog.create({ data: { workspaceId: invitation.workspaceId, actorId: user.id, action: "MEMBER_JOINED", entityType: "Membership", entityId: user.id, metadata: { email } } });
    return true;
  });
  if (!accepted) return { ok: false, message: "This invitation was already used or has expired." };
  updateTag(`workspace:${invitation.workspaceId}:issues`);
  updateTag(`workspace:${invitation.workspaceId}:settings`);
  redirect(`/app/${invitation.workspace.slug}`);
}

export async function createApiKeyAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = apiKeySchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };
  const name = parsed.data.name;
  const slug = String(formData.get("workspaceSlug") ?? "");
  const { user, workspace } = await requireWorkspace(slug, ["OWNER", "ADMIN"]);
  const secret = `od_${randomToken(32)}`;
  const key = await prisma.apiKey.create({ data: { workspaceId: workspace.id, name, keyHash: sha256(secret), keyPrefix: secret.slice(0, 9) } });
  await prisma.auditLog.create({ data: { workspaceId: workspace.id, actorId: user.id, action: "API_KEY_CREATED", entityType: "ApiKey", entityId: key.id, metadata: { name } } });
  updateTag(`workspace:${workspace.id}:settings`);
  return { ok: true, message: "Copy this secret now. It will not be shown again.", data: { secret } };
}

export async function revokeApiKeyAction(formData: FormData): Promise<void> {
  const parsed = revokeApiKeySchema.safeParse({ workspaceSlug: formData.get("workspaceSlug"), keyId: formData.get("keyId") });
  if (!parsed.success) return;
  const { workspaceSlug: slug, keyId } = parsed.data;
  const { user, workspace } = await requireWorkspace(slug, ["OWNER", "ADMIN"]);
  const result = await prisma.apiKey.updateMany({ where: { id: keyId, workspaceId: workspace.id, revokedAt: null }, data: { revokedAt: new Date() } });
  if (result.count) await prisma.auditLog.create({ data: { workspaceId: workspace.id, actorId: user.id, action: "API_KEY_REVOKED", entityType: "ApiKey", entityId: keyId } });
  updateTag(`workspace:${workspace.id}:settings`);
}

export async function changeMemberRoleAction(formData: FormData): Promise<void> {
  const parsed = changeMemberRoleSchema.safeParse({ workspaceSlug: formData.get("workspaceSlug"), membershipId: formData.get("membershipId"), role: formData.get("role") });
  if (!parsed.success) return;
  const { workspaceSlug: slug, membershipId, role } = parsed.data;
  const { user, workspace } = await requireWorkspace(slug, ["OWNER"]);
  const target = await prisma.membership.findFirst({ where: { id: membershipId, workspaceId: workspace.id } });
  if (!target || target.role === "OWNER" || target.role === role || target.userId === user.id) return;
  await prisma.$transaction(async (tx) => {
    await tx.membership.update({ where: { id: target.id }, data: { role } });
    await tx.auditLog.create({ data: { workspaceId: workspace.id, actorId: user.id, action: "MEMBER_ROLE_CHANGED", entityType: "Membership", entityId: target.id, metadata: { from: target.role, to: role } } });
  });
  updateTag(`workspace:${workspace.id}:settings`);
}

export async function removeMemberAction(formData: FormData): Promise<void> {
  const parsed = membershipActionSchema.safeParse({ workspaceSlug: formData.get("workspaceSlug"), membershipId: formData.get("membershipId") });
  if (!parsed.success) return;
  const { workspaceSlug: slug, membershipId } = parsed.data;
  const { user, membership: actorMembership, workspace } = await requireWorkspace(slug, ["OWNER", "ADMIN"]);
  const target = await prisma.membership.findFirst({ where: { id: membershipId, workspaceId: workspace.id } });
  if (!target || target.role === "OWNER" || target.userId === user.id || (actorMembership.role === "ADMIN" && target.role !== "MEMBER")) return;
  await prisma.$transaction(async (tx) => {
    await tx.issue.updateMany({ where: { workspaceId: workspace.id, assigneeId: target.userId }, data: { assigneeId: null } });
    await tx.membership.delete({ where: { id: target.id } });
    await tx.auditLog.create({ data: { workspaceId: workspace.id, actorId: user.id, action: "MEMBER_REMOVED", entityType: "Membership", entityId: target.id, metadata: { removedUserId: target.userId } } });
  });
  updateTag(`workspace:${workspace.id}:settings`);
  updateTag(`workspace:${workspace.id}:issues`);
}

export async function revokeInvitationAction(formData: FormData): Promise<void> {
  const parsed = revokeInvitationSchema.safeParse({ workspaceSlug: formData.get("workspaceSlug"), invitationId: formData.get("invitationId") });
  if (!parsed.success) return;
  const { workspaceSlug: slug, invitationId } = parsed.data;
  const { user, membership, workspace } = await requireWorkspace(slug, ["OWNER", "ADMIN"]);
  const invitation = await prisma.invitation.findFirst({ where: { id: invitationId, workspaceId: workspace.id, acceptedAt: null, revokedAt: null } });
  if (!invitation || (membership.role === "ADMIN" && invitation.role !== "MEMBER")) return;
  const result = await prisma.invitation.updateMany({ where: { id: invitation.id, workspaceId: workspace.id, acceptedAt: null, revokedAt: null }, data: { revokedAt: new Date() } });
  if (result.count) await prisma.auditLog.create({ data: { workspaceId: workspace.id, actorId: user.id, action: "INVITATION_REVOKED", entityType: "Invitation", entityId: invitation.id, metadata: { email: invitation.email } } });
  updateTag(`workspace:${workspace.id}:settings`);
}
