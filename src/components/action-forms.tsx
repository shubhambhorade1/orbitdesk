"use client";

import { useActionState, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { createIssueAction, deleteIssueAction, updateIssueAction } from "@/actions/issues";
import { acceptInvitationAction, createApiKeyAction, createWorkspaceAction, inviteMemberAction } from "@/actions/workspaces";
import type { ActionState } from "@/lib/validation";

const initial: ActionState = { ok: false };
function FormStatus({ state }: { state: ActionState }) {
  if (!state.message) return null;
  return <div className={state.ok ? "notice" : "field-error"} role="status">{state.message}{state.data?.inviteUrl && <div style={{ marginTop: 9, wordBreak: "break-all" }}><a href={state.data.inviteUrl} style={{ textDecoration: "underline" }}>{state.data.inviteUrl}</a></div>}{state.data?.secret && <code style={{ display: "block", marginTop: 8, wordBreak: "break-all" }}>{state.data.secret}</code>}</div>;
}

export function CreateWorkspaceForm() {
  const [state, action, pending] = useActionState(createWorkspaceAction, initial);
  return <form action={action} className="form-card form-grid"><div><h2 style={{ margin: "0 0 7px", fontSize: 17 }}>Create your workspace</h2><p style={{ margin: 0, color: "#59675e", fontSize: 12 }}>A shared home for your team&apos;s projects and issues.</p></div><div className="field"><label htmlFor="workspace-name">Workspace name</label><input id="workspace-name" name="name" placeholder="e.g. Northstar Studio" required minLength={2} maxLength={60} />{state.errors?.name?.map((error) => <p className="field-error" key={error}>{error}</p>)}</div><FormStatus state={state} /><div className="form-actions"><button className="button button-primary" disabled={pending}>{pending ? "Creating…" : "Create workspace"}</button></div></form>;
}

export function IssueForm({ slug, issue, assignees = [] }: { slug: string; issue?: { id: string; title: string; description: string | null; status: string; priority: string; dueDate: Date | null; assigneeId: string | null }; assignees?: { user: { id: string; name: string | null; email: string | null } }[] }) {
  const actionFn = issue ? updateIssueAction : createIssueAction;
  const [state, action, pending] = useActionState(actionFn, initial);
  const router = useRouter();
  const [fields, setFields] = useState({ title: issue?.title ?? "", description: issue?.description ?? "", status: issue?.status ?? "TODO", priority: issue?.priority ?? "MEDIUM", assigneeId: issue?.assigneeId ?? "", dueDate: issue?.dueDate?.toISOString().slice(0, 10) ?? "" });
  const setField = (name: keyof typeof fields) => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setFields((current) => ({ ...current, [name]: event.target.value }));
  return <form action={action} className="form-card form-grid"><input type="hidden" name="workspaceSlug" value={slug} />{issue && <input type="hidden" name="issueId" value={issue.id} />}
    <div className="field"><label htmlFor="title">Issue title</label><input id="title" name="title" value={fields.title} onChange={setField("title")} placeholder="What needs to get done?" required maxLength={120} />{state.errors?.title?.map((error) => <p className="field-error" key={error}>{error}</p>)}</div>
    <div className="field"><label htmlFor="description">Description</label><textarea id="description" name="description" value={fields.description} onChange={setField("description")} placeholder="Add context, links, or acceptance criteria…" rows={5} maxLength={4000} /></div>
    <div className="field"><label htmlFor="assigneeId">Assignee</label><select id="assigneeId" name="assigneeId" value={fields.assigneeId} onChange={setField("assigneeId")}><option value="">Unassigned</option>{assignees.map(({ user }) => <option key={user.id} value={user.id}>{user.name ?? user.email ?? "Workspace member"}</option>)}</select></div>
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}><div className="field"><label htmlFor="status">Status</label><select id="status" name="status" value={fields.status} onChange={setField("status")}><option value="BACKLOG">Backlog</option><option value="TODO">To do</option><option value="IN_PROGRESS">In progress</option><option value="IN_REVIEW">In review</option><option value="DONE">Done</option></select></div><div className="field"><label htmlFor="priority">Priority</label><select id="priority" name="priority" value={fields.priority} onChange={setField("priority")}><option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option><option value="URGENT">Urgent</option></select></div></div>
    <div className="field"><label htmlFor="dueDate">Due date <span>· optional</span></label><input id="dueDate" type="date" name="dueDate" value={fields.dueDate} onChange={setField("dueDate")} /></div>
    <FormStatus state={state} /><div className="form-actions"><button className="button" type="button" onClick={() => router.back()}>Cancel</button><button className="button button-primary" disabled={pending}>{pending ? "Saving…" : issue ? "Save changes" : "Create issue"}</button></div>
  </form>;
}

export function InviteForm({ slug }: { slug: string }) {
  const [state, action, pending] = useActionState(inviteMemberAction, initial);
  return <form action={action} className="form-card form-grid"><input type="hidden" name="workspaceSlug" value={slug} /><div><h2 style={{ margin: "0 0 6px", fontSize: 14 }}>Invite a teammate</h2><p style={{ margin: 0, color: "#59675e", fontSize: 12 }}>The invite link expires in 7 days and can be used once.</p></div><div className="field"><label htmlFor="invite-email">Email address</label><input type="email" id="invite-email" name="email" placeholder="teammate@company.com" required />{state.errors?.email?.map((error) => <p className="field-error" key={error}>{error}</p>)}</div><div className="field"><label htmlFor="invite-role">Role</label><select id="invite-role" name="role" defaultValue="MEMBER"><option value="MEMBER">Member</option><option value="ADMIN">Admin</option></select></div><FormStatus state={state} /><div className="form-actions"><button className="button button-primary" disabled={pending}>{pending ? "Creating invite…" : "Create invitation"}</button></div></form>;
}

export function ApiKeyForm({ slug }: { slug: string }) {
  const [state, action, pending] = useActionState(createApiKeyAction, initial);
  return <form action={action} className="form-card form-grid"><input type="hidden" name="workspaceSlug" value={slug} /><div><h2 style={{ margin: "0 0 6px", fontSize: 14 }}>Create an API key</h2><p style={{ margin: 0, color: "#59675e", fontSize: 12 }}>The secret is shown once. Store it securely.</p></div><div className="field"><label htmlFor="key-name">Key name</label><input id="key-name" name="name" placeholder="Production integration" required minLength={2} maxLength={48} />{state.errors?.name?.map((error) => <p className="field-error" key={error}>{error}</p>)}</div><FormStatus state={state} /><div className="form-actions"><button className="button button-primary" disabled={pending}>{pending ? "Generating…" : "Generate key"}</button></div></form>;
}

export function AcceptInviteForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(async () => acceptInvitationAction(token), initial);
  return <form action={action} className="form-grid"><FormStatus state={state} /><button className="button button-primary" disabled={pending}>{pending ? "Joining…" : "Accept invitation"}</button></form>;
}

export function DeleteIssueForm({ slug, issueId, issueKey }: { slug: string; issueId: string; issueKey: string }) {
  return <form action={deleteIssueAction} onSubmit={(event) => { if (!window.confirm(`Delete ${issueKey}? This action cannot be undone.`)) event.preventDefault(); }}><input type="hidden" name="workspaceSlug" value={slug} /><input type="hidden" name="issueId" value={issueId} /><button className="button" style={{ color: "#bd5543", borderColor: "#efd7d2" }}>Delete issue</button></form>;
}
