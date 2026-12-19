import Link from "next/link";

export default function NotFoundPage() {
  return <main className="app-content"><section className="panel"><div className="eyebrow"><span className="eyebrow-dot" /> 404</div><h1>Page not found</h1><p>This page may have moved, or the address may be incorrect.</p><Link className="button button-primary" href="/">Go to OrbitDesk</Link></section></main>;
}
