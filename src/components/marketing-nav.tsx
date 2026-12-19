import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Brand } from "@/components/brand";

export function MarketingNav() {
  return <nav className="marketing-nav"><Link href="/" aria-label="OrbitDesk home"><Brand /></Link><div className="nav-links"><Link href="/pricing">Pricing</Link><Link href="/docs">Docs</Link><Link className="button" href="/login">Sign in</Link><Link className="button button-primary" href="/login">Get started <ArrowUpRight size={14} /></Link></div></nav>;
}
