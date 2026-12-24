import type { Metadata } from "next";
import Link from "next/link";
import { Check, ArrowUpRight } from "lucide-react";
import { MarketingNav } from "@/components/marketing-nav";
import { MarketingFooter } from "@/components/marketing-footer";

export const metadata: Metadata = { title: "Pricing preview", description: "Sample OrbitDesk plans. Billing and member limits are not active." };

const plans = [
  { name: "Starter", price: "$0", copy: "A little structure for a small team.", features: ["Issue tracking and activity overview", "GitHub sign-in", "Member roles and invitations"] },
  { name: "Team", price: "$12", copy: "More room for teams in motion.", features: ["Issue tracking and filters", "API keys and integrations", "Workspace audit history"] },
];

export default function PricingPage() {
  return <><MarketingNav /><main className="section" style={{ minHeight: "74vh" }}><div style={{ textAlign: "center", maxWidth: 650, margin: "0 auto 38px" }}><div className="eyebrow"><span className="eyebrow-dot" /> Pricing preview</div><h1 style={{ fontSize: 49, letterSpacing: "-.07em", margin: "17px 0 12px" }}>Room to do your best work.</h1><p style={{ color: "#59675e", fontSize: 13, lineHeight: 1.7 }}>Sample prices and feature lists only. Billing, subscriptions, and plan limits are not active.</p></div><div className="feature-grid" style={{ maxWidth: 830, margin: "auto" }}>{plans.map((plan) => <article key={plan.name} className="feature-card" style={{ padding: 26 }}><div className="eyebrow" style={{ letterSpacing: ".05em" }}>{plan.name} · sample plan</div><h2 style={{ fontSize: 42, letterSpacing: "-.06em", margin: "17px 0 6px" }}>{plan.price}<span style={{ fontSize: 12, color: "#59675e", letterSpacing: 0 }}>{plan.name === "Team" ? " / member / month (sample)" : " / month (sample)"}</span></h2><p style={{ color: "#59675e", fontSize: 12, margin: "0 0 24px" }}>{plan.copy}</p>{plan.features.map((feature) => <p key={feature} style={{ display: "flex", gap: 9, alignItems: "center", color: "#56635b", fontSize: 12 }}><Check size={14} color="#49845b" />{feature}</p>)}<Link className="button button-primary" style={{ width: "100%", marginTop: 12 }} href="/login">Try OrbitDesk <ArrowUpRight size={13} /></Link></article>)}</div></main><MarketingFooter /></>;
}
