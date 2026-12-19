import Link from "next/link";
import { redirect } from "next/navigation";
import { requireWorkspace, getAuditLogs } from "@/lib/dal";
import { connection } from "next/server";

export const instant = false;

const labels: Record<string, string> = { WORKSPACE_CREATED: "created the workspace", MEMBER_INVITED: "invited a teammate", MEMBER_JOINED: "joined the workspace", MEMBER_ROLE_CHANGED: "changed a member role", MEMBER_REMOVED: "removed a member", INVITATION_REVOKED: "revoked an invitation", ISSUE_CREATED: "created an issue", ISSUE_UPDATED: "updated an issue", ISSUE_DELETED: "deleted an issue", API_KEY_CREATED: "created an API key", API_KEY_REVOKED: "revoked an API key" };

export default async function AuditPage({ params, searchParams }: { params: Promise<{ workspace: string }>; searchParams: Promise<{ page?: string | string[] }> }) {
  await connection();
  const [{ workspace: slug }, query] = await Promise.all([params, searchParams]);
  const { workspace } = await requireWorkspace(slug, ["OWNER", "ADMIN"]);
  const pageValue = Array.isArray(query.page) ? query.page[0] : query.page;
  const page = pageValue === undefined ? 1 : Number(pageValue);
  if (!Number.isInteger(page) || page < 1 || page > 10000) redirect(`/app/${slug}/audit`);
  const logs = await getAuditLogs(workspace.id, page, 25);
  const pageHref = (number: number) => `/app/${slug}/audit?${new URLSearchParams({ page: String(number) })}`;
  return <main className="app-content"><div className="page-title-row"><div><div className="eyebrow"><span className="eyebrow-dot" /> Workspace settings</div><h1 style={{ marginTop: 8 }}>Activity log</h1><p>Recent changes made in {workspace.name}.</p></div></div><section className="panel"><div className="panel-title"><div><h2>Workspace events</h2><p>{logs.total} total event{logs.total === 1 ? "" : "s"} · Page {logs.page} of {logs.pages}</p></div></div>{logs.items.length ? <div className="activity-list">{logs.items.map((log) => { const metadata = log.metadata && typeof log.metadata === "object" ? log.metadata : {}; const actor = log.actor?.name ?? log.actor?.email ?? ("source" in metadata && metadata.source === "webhook" ? "Webhook integration" : "source" in metadata && metadata.source === "api" ? "API integration" : "Former workspace member"); const detail = "email" in metadata ? ` · ${String(metadata.email)}` : "key" in metadata ? ` · ${String(metadata.key)}` : "from" in metadata && "to" in metadata ? ` · ${String(metadata.from).toLowerCase()} → ${String(metadata.to).toLowerCase()}` : ""; return <div className="activity-item" key={log.id}><span className="activity-icon">↗</span><div><p><b>{actor}</b> {labels[log.action] ?? "made a change"}{detail}</p><small>{new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(log.createdAt)}</small></div></div>; })}</div> : <p className="empty-copy">No events on this page.</p>}<div className="table-footer"><span>Showing {logs.items.length} of {logs.total}</span><nav className="pagination" aria-label="Activity log pages">{page > 1 && <Link href={pageHref(page - 1)} aria-label="Previous page">‹</Link>}<span className="active" aria-current="page">{page}</span>{page < logs.pages && <Link href={pageHref(page + 1)} aria-label="Next page">›</Link>}</nav></div></section></main>;
}
