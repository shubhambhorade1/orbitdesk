import Link from "next/link";
import { ArrowUpRight, Plus } from "lucide-react";
import { requireWorkspace } from "@/lib/dal";
import { DashboardStream } from "@/components/dashboard-panels";
import { connection } from "next/server";

export const instant = false;

export default async function DashboardPage({ params }: { params: Promise<{ workspace: string }> }) {
  await connection();
  const { workspace: slug } = await params;
  const { user, workspace } = await requireWorkspace(slug);
  return <main className="app-content"><div className="page-title-row"><div><div className="eyebrow" style={{ fontSize: 12 }}><span className="eyebrow-dot" /> Your workspace</div><h1 style={{ marginTop: 8 }}>Good morning, {user.name?.split(" ")[0] ?? "there"}.</h1><p>Here’s the shape of work in {workspace.name} today.</p></div><Link className="button button-primary" href={`/app/${slug}/issues/new`}><Plus size={13} /> New issue</Link></div><DashboardStream workspaceId={workspace.id} slug={slug} /><div style={{ marginTop: 14, display: "flex", justifyContent: "flex-end" }}><Link href={`/app/${slug}/audit`} className="eyebrow" style={{ fontSize: 12, letterSpacing: 0 }}>View workspace activity <ArrowUpRight size={12} /></Link></div></main>;
}
