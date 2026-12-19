import Link from "next/link";
import { Brand } from "@/components/brand";

export function MarketingFooter() {
  return <footer className="marketing-footer"><Brand /><span>© 2026 OrbitDesk</span><span><Link href="/docs">Documentation</Link>　·　<Link href="/pricing">Pricing</Link></span></footer>;
}
