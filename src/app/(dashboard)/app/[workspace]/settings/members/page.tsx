import { InviteForm } from "@/components/action-forms";
import { connection } from "next/server";
import { requireWorkspace, listWorkspaceMembers } from "@/lib/dal";

export const instant = false;

export default async function MembersPage({ params }: { params: Promise<{ workspace: string }> }) {
  await connection();
  const { workspace: slug } = await params;
  const { workspace, membership } = await requireWorkspace(slug);
  const members = await listWorkspaceMembers(workspace.id);
  const canInvite = membership.role === "OWNER" || membership.role === "ADMIN";
  return <main className="app-content"><div className="page-title-row"><div><div className="eyebrow" style={{ fontSize: 9 }}><span className="eyebrow-dot" /> Workspace settings</div><h1 style={{ marginTop: 8 }}>Members</h1><p>Manage who has access to {workspace.name}.</p></div></div><div className="dashboard-grid"><section className="panel"><div className="panel-title"><div><h2>People</h2><p>{members.length} workspace member{members.length === 1 ? "" : "s"}</p></div></div><table className="issue-table" style={{ marginTop: 12 }}><thead><tr><th>Member</th><th>Role</th><th>Joined</th></tr></thead><tbody>{members.map((member) => <tr key={member.id}><td><span className="assignee"><span className="tiny-avatar">{(member.user.name ?? member.user.email ?? "M").slice(0, 1).toUpperCase()}</span><span><b style={{ color: "#344239" }}>{member.user.name ?? "OrbitDesk member"}</b><small style={{ display: "block", marginTop: 3, color: "#8c9690", fontSize: 8 }}>{member.user.email}</small></span></span></td><td><span className="badge">{member.role.toLowerCase()}</span></td><td>{new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(member.createdAt)}</td></tr>)}</tbody></table></section>{canInvite ? <InviteForm slug={slug} /> : <section className="panel"><h2 style={{ fontSize: 12 }}>Invite teammates</h2><p style={{ color: "#839087", fontSize: 10, lineHeight: 1.7 }}>Only workspace owners and admins can invite new members.</p></section>}</div></main>;
}
