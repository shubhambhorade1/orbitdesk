import { Suspense } from "react";
import Link from "next/link";
import { ArrowUpRight, CircleCheck, CircleDot, Clock3, ListTodo, Plus, Users } from "lucide-react";
import { getWorkspaceSummary } from "@/lib/dal";
import { DashboardChart } from "@/components/dashboard-chart";

const statusNames: Record<string, string> = { BACKLOG: "Backlog", TODO: "To do", IN_PROGRESS: "In progress", IN_REVIEW: "In review", DONE: "Done" };
const statusClasses: Record<string, string> = { BACKLOG: "badge", TODO: "badge", IN_PROGRESS: "badge badge-progress", IN_REVIEW: "badge badge-review", DONE: "badge badge-done" };

export function AnalyticsSkeleton() { return <div className="skeleton" />; }

export async function AnalyticsPanels({ workspaceId, slug }: { workspaceId: string; slug: string }) {
  const summary = await getWorkspaceSummary(workspaceId);
  const count = (status: string) => summary.statusCounts.find((entry) => entry.status === status)?._count._all ?? 0;
  const open = summary.total - count("DONE");
  const closedPercent = summary.total ? Math.round((count("DONE") / summary.total) * 100) : 0;
  const cards = [
    { title: "Open issues", value: open, foot: "Across all statuses", icon: <ListTodo size={13} /> },
    { title: "Completed", value: count("DONE"), foot: `${closedPercent}% completion rate`, icon: <CircleCheck size={13} /> },
    { title: "In progress", value: count("IN_PROGRESS"), foot: "Moving this week", icon: <Clock3 size={13} /> },
    { title: "Team members", value: summary.memberCount, foot: "Workspace members", icon: <Users size={13} /> },
  ];
  const max = Math.max(1, ...summary.statusCounts.map((entry) => entry._count._all));
  return <>
    <div className="metrics-grid">{cards.map((card) => <div className="metric" key={card.title}><div className="metric-label">{card.title}<span>{card.icon}</span></div><div className="metric-value">{card.value}</div><div className="metric-foot">{card.foot}</div></div>)}</div>
    <div className="dashboard-grid">
      <section className="panel"><div className="panel-title"><div><h2>Issue activity</h2><p>New issues created over the past 30 days</p></div><span className="badge">Last 30 days</span></div><DashboardChart data={summary.daily} /></section>
      <section className="panel"><div className="panel-title"><div><h2>By status</h2><p>Current issue distribution</p></div><CircleDot size={15} color="#89968e" /></div><div className="status-list">{["TODO", "IN_PROGRESS", "IN_REVIEW", "BACKLOG", "DONE"].map((status) => <div className="status-row" key={status}><span>{statusNames[status]}</span><div className="status-track"><div className="status-fill" style={{ width: `${(count(status) / max) * 100}%` }} /></div><b>{count(status)}</b></div>)}</div></section>
    </div>
    <div className="dashboard-grid" style={{ marginTop: 15 }}>
      <section className="panel"><div className="panel-title"><div><h2>Recently updated</h2><p>The latest changes from your workspace</p></div><Link href={`/app/${slug}/issues`} className="eyebrow" style={{ fontSize: 12, letterSpacing: 0 }}>All issues <ArrowUpRight size={12} /></Link></div>
        {summary.recent.length ? <div style={{ marginTop: 10 }}><table className="issue-table"><thead><tr><th>Issue</th><th>Status</th><th>Priority</th><th>Updated</th></tr></thead><tbody>{summary.recent.map((issue) => <tr key={issue.id}><td><span className="issue-key">{issue.key}</span><span className="issue-title">{issue.title}</span></td><td><span className={statusClasses[issue.status]}>{statusNames[issue.status]}</span></td><td><span className={issue.priority === "URGENT" ? "badge badge-urgent" : "badge"}>{issue.priority.toLowerCase()}</span></td><td>{new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(issue.updatedAt)}</td></tr>)}</tbody></table></div> : <div style={{ padding: "25px 0", textAlign: "center", color: "#8d9891", fontSize: 12 }}>No issues yet. Create the first one to get started.</div>}
      </section>
      <section className="panel"><div className="panel-title"><div><h2>Quick actions</h2><p>Keep the work moving</p></div><Plus size={15} color="#89968e" /></div><div className="activity-list"><Link className="activity-item" href={`/app/${slug}/issues/new`}><span className="activity-icon"><Plus size={13} /></span><div><p><b>Create an issue</b></p><small>Capture a task or blocker for your team</small></div></Link><Link className="activity-item" href={`/app/${slug}/settings/members`}><span className="activity-icon"><Users size={13} /></span><div><p><b>Invite a teammate</b></p><small>Bring someone into this workspace</small></div></Link></div></section>
    </div>
  </>;
}

export function DashboardStream({ workspaceId, slug }: { workspaceId: string; slug: string }) {
  return <Suspense fallback={<AnalyticsSkeleton />}><AnalyticsPanels workspaceId={workspaceId} slug={slug} /></Suspense>;
}
