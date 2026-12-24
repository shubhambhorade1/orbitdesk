import Link from "next/link";
import { auth } from "@/lib/auth";
import { getInvitation } from "@/lib/dal";
import { sha256 } from "@/lib/security";
import { AcceptInviteForm } from "@/components/action-forms";
import { Brand } from "@/components/brand";
import { connection } from "next/server";

export const instant = false;

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  await connection();
  const { token } = await params;
  const invitation = await getInvitation(sha256(token));
  const session = await auth();
  const valid = invitation && !invitation.acceptedAt && !invitation.revokedAt && invitation.expiresAt > new Date();
  return <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 20, background: "#f7f9f7" }}><section className="form-card" style={{ width: "min(100%, 430px)" }}><Link href="/"><Brand /></Link>{valid ? <><div className="eyebrow" style={{ marginTop: 32 }}><span className="eyebrow-dot" /> Workspace invitation</div><h1 style={{ fontSize: 27, letterSpacing: "-.06em", margin: "12px 0 7px" }}>Join {invitation.workspace.name}</h1><p style={{ color: "#59675e", fontSize: 12, lineHeight: 1.7 }}>You’ve been invited as a <b>{invitation.role.toLowerCase()}</b> using <b>{invitation.email}</b>. This link expires {new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(invitation.expiresAt)}.</p>{session?.user ? <AcceptInviteForm token={token} /> : <Link className="button button-primary" href={`/login?callbackUrl=${encodeURIComponent(`/invite/${token}`)}`}>Sign in to accept</Link>}</> : <><h1 style={{ fontSize: 25, marginTop: 30 }}>Invitation unavailable</h1><p style={{ color: "#59675e", fontSize: 12 }}>This invitation was used, expired, or is no longer valid.</p><Link className="button" href="/">Back to OrbitDesk</Link></>}</section></main>;
}
