import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { getIssue, requireWorkspace, listWorkspaceAssignees } from "@/lib/dal";
import { DeleteIssueForm, IssueForm } from "@/components/action-forms";
import { connection } from "next/server";

export const instant = false;

export default async function EditIssuePage({ params }: { params: Promise<{ workspace: string; issueId: string }> }) {
  await connection();
  const { workspace: slug, issueId } = await params;
  const { workspace, membership } = await requireWorkspace(slug);
  const issue = await getIssue(workspace.id, issueId);
  if (!issue) notFound();
  const assignees = await listWorkspaceAssignees(workspace.id);
  return <main className="app-content"><div className="page-title-row"><div><Link href={`/app/${slug}/issues`} className="eyebrow" style={{ letterSpacing: 0 }}><ChevronLeft size={12} /> All issues</Link><h1 style={{ marginTop: 10 }}>Edit {issue.key}</h1><p>Update this issue and keep everyone in sync.</p></div></div><IssueForm slug={slug} issue={issue} assignees={assignees} />{(membership.role === "OWNER" || membership.role === "ADMIN") && <div style={{ maxWidth: 650, marginTop: 16 }}><DeleteIssueForm slug={slug} issueId={issue.id} issueKey={issue.key} /></div>}</main>;
}
