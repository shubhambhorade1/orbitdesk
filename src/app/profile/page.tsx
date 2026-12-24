import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, LogOut } from "lucide-react";
import { auth } from "@/lib/auth";
import { listUserWorkspaces } from "@/lib/dal";
import { signOutAction } from "@/actions/auth";
import { Brand } from "@/components/brand";
import { connection } from "next/server";

export const instant = false;

export default async function ProfilePage() {
  await connection();
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const workspaces = await listUserWorkspaces(session.user.id);
  return <main className="section" style={{ minHeight: "100vh", maxWidth: 850 }}><Link href="/app" className="eyebrow" style={{ letterSpacing: 0 }}><ArrowLeft size={13} /> Back to workspaces</Link><div style={{ marginTop: 30 }}><Brand /></div><h1 style={{ fontSize: 35, letterSpacing: "-.06em", marginBottom: 8 }}>Your profile</h1><p style={{ color: "#7e8982", fontSize: 12 }}>Profile details from your GitHub account.</p><section className="feature-card" style={{ marginTop: 25, display: "flex", gap: 18, alignItems: "center" }}><span className="user-avatar" style={{ width: 52, height: 52, fontSize: 17 }}>{(session.user.name ?? session.user.email ?? "U").slice(0, 1).toUpperCase()}</span><div><b style={{ fontSize: 14 }}>{session.user.name ?? "OrbitDesk user"}</b><p style={{ margin: "5px 0 0", color: "#59675e", fontSize: 12 }}>{session.user.email}</p></div></section><h2 style={{ fontSize: 14, margin: "30px 0 11px" }}>Your workspaces</h2><div style={{ display: "grid", gap: 9 }}>{workspaces.map(({ workspace, role }) => <Link key={workspace.id} href={`/app/${workspace.slug}`} className="feature-card" style={{ minHeight: 0, display: "flex", justifyContent: "space-between" }}><b style={{ fontSize: 12 }}>{workspace.name}</b><span className="badge">{role.toLowerCase()}</span></Link>)}</div><form action={signOutAction} style={{ marginTop: 25 }}><button className="button"><LogOut size={13} /> Sign out</button></form></main>;
}
