import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { IssueForm } from "@/components/action-forms";
import { requireWorkspace, listWorkspaceAssignees } from "@/lib/dal";
import { connection } from "next/server";

export const instant = false;

export default async function NewIssuePage({ params }: { params: Promise<{ workspace: string }> }) {
  await connection();
  const { workspace: slug } = await params;
  const { workspace } = await requireWorkspace(slug);
  const assignees = await listWorkspaceAssignees(workspace.id);
  return <main className="app-content"><div className="page-title-row"><div><Link href={`/app/${slug}/issues`} className="eyebrow" style={{ letterSpacing: 0 }}><ChevronLeft size={12} /> All issues</Link><h1 style={{ marginTop: 10 }}>Create an issue</h1><p>Add the details your team needs to make progress.</p></div></div><IssueForm slug={slug} assignees={assignees} /></main>;
}
