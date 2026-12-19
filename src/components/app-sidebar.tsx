"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, ChevronDown, CircleHelp, LayoutDashboard, ListTodo, LogOut, ShieldCheck, Users } from "lucide-react";
import { Brand } from "@/components/brand";
import { signOutAction } from "@/actions/auth";

export function AppSidebar({ slug, name, userName, userEmail, role }: { slug: string; name: string; userName: string; userEmail: string; role: string }) {
  const path = usePathname();
  const nav = [
    { label: "Overview", href: `/app/${slug}`, icon: <LayoutDashboard /> },
    { label: "Issues", href: `/app/${slug}/issues`, icon: <ListTodo /> },
    { label: "Activity log", href: `/app/${slug}/audit`, icon: <Activity /> },
  ];
  const settings = [
    { label: "Members", href: `/app/${slug}/settings/members`, icon: <Users /> },
    { label: "API keys", href: `/app/${slug}/settings/api-keys`, icon: <ShieldCheck /> },
  ];
  return <aside className="app-sidebar"><div className="sidebar-brand"><Link href="/"><Brand /></Link></div>
    <Link className="workspace-switch" href="/app?switch=1" aria-label="Switch workspace"><span className="workspace-avatar">{name.slice(0, 1).toUpperCase()}</span><span className="workspace-meta"><b>{name}</b><span>{role.toLowerCase()} workspace</span></span><ChevronDown size={13} color="#89968e" /></Link>
    <div className="sidebar-label">Workspace</div><nav className="side-nav">{nav.map((item) => <Link className={path === item.href || (item.href.endsWith("issues") && path.includes("/issues")) ? "active" : ""} href={item.href} key={item.label}>{item.icon}<span>{item.label}</span></Link>)}</nav>
    <div className="sidebar-label" style={{ marginTop: 25 }}>Manage</div><nav className="side-nav">{settings.map((item) => <Link className={path.includes(item.href) ? "active" : ""} href={item.href} key={item.label}>{item.icon}<span>{item.label}</span></Link>)}</nav>
    <div className="sidebar-bottom"><div className="upgrade-card"><b>Built for steady progress</b><p>Keep work organized across every project.</p><Link href="/pricing">Explore plans ↗</Link></div><div className="user-card"><span className="user-avatar">{userName.slice(0, 1).toUpperCase()}</span><div><Link href="/profile"><b>{userName}</b></Link><span>{userEmail}</span></div><form action={signOutAction}><button type="submit" aria-label="Sign out" style={{ border: 0, background: "transparent", cursor: "pointer", padding: 4 }}><LogOut size={14} color="#8c9690" /></button></form></div></div>
  </aside>;
}

export function AppTopbar({ workspaceName, page }: { workspaceName: string; page: string }) {
  return <header className="app-topbar"><div className="breadcrumb">Workspace <span style={{ margin: "0 7px", color: "#c3cbc5" }}>/</span> <b>{page || workspaceName}</b></div><div className="top-actions"><Link className="icon-button" href="/docs" title="Help"><CircleHelp size={14} /></Link></div></header>;
}
