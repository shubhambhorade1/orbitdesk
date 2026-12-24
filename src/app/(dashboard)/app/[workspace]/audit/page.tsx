import { requireWorkspace, getAuditLogs } from "@/lib/dal";
import { connection } from "next/server";

const labels: Record<string, string> = { WORKSPACE_CREATED: "created the workspace", MEMBER_INVITED: "invited a teammate", MEMBER_JOINED: "joined the workspace", ISSUE_CREATED: "created an issue", ISSUE_UPDATED: "updated an issue", ISSUE_DELETED: "deleted an issue", API_KEY_CREATED: "created an API key", API_KEY_REVOKED: "revoked an API key" };
export const instant = false;

export default async function AuditPage({ params }: { params: Promise<{ workspace: string }> }) {
  await connection();
  const { workspace: slug } = await params;
  const { workspace } = await requireWorkspace(slug, ["OWNER", "ADMIN"]);
  const logs = await getAuditLogs(workspace.id);
  return <main className="app-content"><div className="page-title-row"><div><div className="eyebrow" style={{ fontSize: 9 }}><span className="eyebrow-dot" /> Workspace settings</div><h1 style={{ marginTop: 8 }}>Activity log</h1><p>Recent changes made in {workspace.name}.</p></div></div><section className="panel"><div className="panel-title"><div><h2>Recent events</h2><p>Showing the latest {logs.length} events</p></div></div>{logs.length ? <div className="activity-list">{logs.map((log) => <div className="activity-item" key={log.id}><span className="activity-icon">↗</span><div><p><b>{String(log.metadata && typeof log.metadata === "object" && "email" in log.metadata ? log.metadata.email : "A workspace member")}</b> {labels[log.action] ?? "made a change"}{log.metadata && typeof log.metadata === "object" && "key" in log.metadata ? ` · ${String(log.metadata.key)}` : ""}</p><small>{new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(log.createdAt)}</small></div></div>)}</div> : <p style={{ padding: 24, textAlign: "center", color: "#8a958e", fontSize: 10 }}>No events yet.</p>}</section></main>;
}
