import { ApiKeyForm } from "@/components/action-forms";
import { revokeApiKeyAction } from "@/actions/workspaces";
import { requireWorkspace, listApiKeys } from "@/lib/dal";
import { connection } from "next/server";

export const instant = false;

export default async function ApiKeysPage({ params }: { params: Promise<{ workspace: string }> }) {
  await connection();
  const { workspace: slug } = await params;
  const { workspace, membership } = await requireWorkspace(slug);
  const keys = await listApiKeys(workspace.id);
  const canManage = membership.role === "OWNER" || membership.role === "ADMIN";
  return <main className="app-content"><div className="page-title-row"><div><div className="eyebrow" style={{ fontSize: 12 }}><span className="eyebrow-dot" /> Developer settings</div><h1 style={{ marginTop: 8 }}>API keys</h1><p>Connect tools to {workspace.name} through the REST API.</p></div></div>{canManage ? <div className="dashboard-grid"><section className="panel"><div className="panel-title"><div><h2>Active keys</h2><p>Keys are stored as hashes and only shown once.</p></div></div><table className="issue-table" style={{ marginTop: 12 }}><thead><tr><th>Name</th><th>Key</th><th>Last used</th><th>Status</th><th /></tr></thead><tbody>{keys.map((key) => <tr key={key.id}><td className="issue-title">{key.name}</td><td><code>{key.keyPrefix}••••••</code></td><td>{key.lastUsedAt ? new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(key.lastUsedAt) : "Never"}</td><td><span className={key.revokedAt ? "badge badge-urgent" : "badge badge-done"}>{key.revokedAt ? "revoked" : "active"}</span></td><td>{!key.revokedAt && <form action={revokeApiKeyAction}><input type="hidden" name="workspaceSlug" value={slug} /><input type="hidden" name="keyId" value={key.id} /><button className="button" style={{ minHeight: 27, padding: "0 8px", fontSize: 12 }}>Revoke</button></form>}</td></tr>)}</tbody></table>{!keys.length && <p style={{ textAlign: "center", padding: 22, color: "#59675e", fontSize: 12 }}>No API keys created yet.</p>}</section><ApiKeyForm slug={slug} /></div> : <section className="panel"><h2 style={{ fontSize: 12 }}>Admin access required</h2><p style={{ color: "#59675e", fontSize: 12 }}>Only owners and admins can manage API keys.</p></section>}<p style={{ color: "#59675e", fontSize: 12, marginTop: 16 }}>API docs: <code>GET/POST /api/v1/workspaces/{workspace.slug}/issues</code></p></main>;
}
