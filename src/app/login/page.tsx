import type { Metadata } from "next";
import { signIn } from "@/lib/auth";
import { Brand } from "@/components/brand";
import Link from "next/link";
import { Github, ShieldCheck } from "lucide-react";
import { safeReturnPath } from "@/lib/security";

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };
export const instant = false;

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const rawCallback = (await searchParams).callbackUrl;
  const requested = Array.isArray(rawCallback) ? rawCallback[0] : rawCallback;
  const redirectTo = safeReturnPath(requested);
  const e2eEnabled = process.env.E2E_TEST_AUTH === "true" && process.env.NODE_ENV !== "production";
  return <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 20, background: "#f7f9f7" }}><div style={{ width: "min(100%, 390px)", background: "white", border: "1px solid #e8ece9", borderRadius: 17, padding: 31, boxShadow: "0 20px 60px #243c2d0c" }}><Link href="/"><Brand /></Link><div className="eyebrow" style={{ marginTop: 35 }}><span className="eyebrow-dot" /> Welcome to OrbitDesk</div><h1 style={{ margin: "12px 0 8px", fontSize: 29, letterSpacing: "-.06em" }}>Good to see you.</h1><p style={{ margin: "0 0 25px", color: "#59675e", fontSize: 12, lineHeight: 1.65 }}>Sign in to get back to your team&apos;s work.</p>{e2eEnabled && <form action={async (formData) => { "use server"; await signIn("credentials", { email: formData.get("email"), password: formData.get("password"), redirectTo }); }} style={{ display: "grid", gap: 10, marginBottom: 13 }}><input aria-label="Email address" name="email" type="email" placeholder="Test account email" required className="field" style={{ border: "1px solid #e4e9e5", borderRadius: 8, padding: "11px 12px", fontSize: 12 }} /><input aria-label="Password" name="password" type="password" placeholder="Test password" required style={{ border: "1px solid #e4e9e5", borderRadius: 8, padding: "11px 12px", fontSize: 12 }} /><button className="button button-primary" style={{ width: "100%", minHeight: 43 }}>Continue with test account</button></form>}<form action={async () => { "use server"; await signIn("github", { redirectTo }); }}><button className="button button-dark" style={{ width: "100%", minHeight: 45 }}><Github size={16} /> Continue with GitHub</button></form><div style={{ borderTop: "1px solid #edf0ed", marginTop: 22, paddingTop: 17, display: "flex", gap: 8, color: "#59675e", fontSize: 12, lineHeight: 1.6 }}><ShieldCheck size={14} /> Your workspaces are private to the people you invite.</div><p style={{ margin: "22px 0 0", textAlign: "center", fontSize: 12, color: "#59675e" }}>New to OrbitDesk? Sign in to create your first workspace.</p></div><Link href="/" style={{ position: "fixed", top: 22, left: 25, fontSize: 12, color: "#59675e" }}>← Back to home</Link></main>;
}
