"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireWorkspace } from "@/lib/dal";
import { createIssue, deleteIssue, setIssueStatus, updateIssue } from "@/lib/domain/issues";
import { createIssueSchema, deleteIssueSchema, fieldErrors, quickIssueStatusSchema, updateIssueSchema, type ActionState } from "@/lib/validation";

function values(formData: FormData) {
  return {
    title: formData.get("title"),
    description: formData.get("description") ?? "",
    status: formData.get("status") || "TODO",
    priority: formData.get("priority") || "MEDIUM",
    assigneeId: formData.get("assigneeId") || "",
    dueDate: formData.get("dueDate") ?? "",
  };
}

export async function createIssueAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const slug = String(formData.get("workspaceSlug") ?? "");
  const { user, workspace } = await requireWorkspace(slug);
  const parsed = createIssueSchema.safeParse(values(formData));
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };
  const issue = await createIssue({
    workspaceId: workspace.id,
    title: parsed.data.title,
    description: parsed.data.description || undefined,
    status: parsed.data.status,
    priority: parsed.data.priority,
    assigneeId: parsed.data.assigneeId || undefined,
    dueDate: parsed.data.dueDate ? new Date(`${parsed.data.dueDate}T00:00:00.000Z`) : undefined,
    reporterId: user.id,
    actorId: user.id,
  });
  if (!issue) return { ok: false, message: "Choose a member of this workspace as the assignee." };
  updateTag(`workspace:${workspace.id}:issues`);
  redirect(`/app/${slug}/issues/${issue.id}`);
}

export async function updateIssueAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const slug = String(formData.get("workspaceSlug") ?? "");
  const { user, workspace } = await requireWorkspace(slug);
  const parsed = updateIssueSchema.safeParse({ ...values(formData), issueId: formData.get("issueId") });
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };
  const issue = await updateIssue({
    ...parsed.data,
    assigneeId: parsed.data.assigneeId || undefined,
    description: parsed.data.description || undefined,
    dueDate: parsed.data.dueDate ? new Date(`${parsed.data.dueDate}T00:00:00.000Z`) : undefined,
    workspaceId: workspace.id,
    actorId: user.id,
  });
  if (!issue) return { ok: false, message: "Issue not found, or the selected assignee is not a workspace member." };
  updateTag(`workspace:${workspace.id}:issues`);
  return { ok: true, message: `${issue.key} was updated.` };
}

export async function deleteIssueAction(formData: FormData): Promise<void> {
  const parsed = deleteIssueSchema.safeParse({ workspaceSlug: formData.get("workspaceSlug"), issueId: formData.get("issueId") });
  if (!parsed.success) return;
  const { workspaceSlug: slug, issueId } = parsed.data;
  const { user, workspace } = await requireWorkspace(slug, ["OWNER", "ADMIN"]);
  await deleteIssue(workspace.id, issueId, user.id);
  updateTag(`workspace:${workspace.id}:issues`);
  redirect(`/app/${slug}/issues`);
}

export async function quickUpdateIssueStatusAction(workspaceSlug: string, issueId: string, status: string): Promise<ActionState> {
  const parsed = quickIssueStatusSchema.safeParse({ workspaceSlug, issueId, status });
  if (!parsed.success) return { ok: false, message: "Choose a valid issue status." };
  const { user, workspace } = await requireWorkspace(parsed.data.workspaceSlug);
  const updated = await setIssueStatus({ workspaceId: workspace.id, issueId: parsed.data.issueId, actorId: user.id, status: parsed.data.status });
  if (!updated) return { ok: false, message: "Issue not found in this workspace." };
  updateTag(`workspace:${workspace.id}:issues`);
  return { ok: true };
}
