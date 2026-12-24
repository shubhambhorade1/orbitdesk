import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser, listUserWorkspaces } from "@/lib/dal";
import { CreateWorkspaceForm } from "@/components/action-forms";
import { connection } from "next/server";

export const instant = false;

export default async function WorkspacePickerPage({ searchParams }: { searchParams: Promise<{ switch?: string }> }) {
  await connection();
  const { switch: showPicker } = await searchParams;
  const user = await requireUser();
  const memberships = await listUserWorkspaces(user.id);
  if (memberships.length === 1 && showPicker !== "1") redirect(`/app/${memberships[0].workspace.slug}`);
  return <main style={{ maxWidth: 820, margin: "70px auto", padding: 20 }}><div style={{ marginBottom: 28 }}><div className="eyebrow"><span className="eyebrow-dot" /> Your OrbitDesk</div><h1 style={{ fontSize: 32, letterSpacing: "-.06em", margin: "12px 0 6px" }}>{memberships.length ? "Choose a workspace" : "Start with a workspace"}</h1><p style={{ color: "#7b8780", fontSize: 12 }}>Signed in as {user.email}</p></div>{memberships.length > 0 && <div style={{ display: "grid", gap: 9, marginBottom: 30 }}>{memberships.map(({ workspace, role }) => <Link key={workspace.id} href={`/app/${workspace.slug}`} className="feature-card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", minHeight: 0 }}><div><b style={{ fontSize: 12 }}>{workspace.name}</b><p style={{ margin: "5px 0 0", color: "#59675e", fontSize: 12 }}>{role.toLowerCase()}</p></div><span style={{ color: "#29734d" }}>Open →</span></Link>)}</div>}<CreateWorkspaceForm /></main>;
}
