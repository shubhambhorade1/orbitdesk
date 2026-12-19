import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { requireWorkspace, getIssues } from "@/lib/dal";
import { issueListQuerySchema } from "@/lib/validation";
import { QuickStatus } from "@/components/quick-status";
import { redirect } from "next/navigation";
import { connection } from "next/server";

export const instant = false;

const titles: Record<string, string> = { BACKLOG: "Backlog", TODO: "To do", IN_PROGRESS: "In progress", IN_REVIEW: "In review", DONE: "Done" };

export default async function IssuesPage({ params, searchParams }: { params: Promise<{ workspace: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await connection();
  const [{ workspace: slug }, query] = await Promise.all([params, searchParams]);
  const { workspace } = await requireWorkspace(slug);
  const firstValues = Object.fromEntries(Object.entries(query).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value]));
  const parsed = issueListQuerySchema.safeParse(firstValues);
  if (!parsed.success) redirect(`/app/${slug}/issues`);
  const { q, status, page, pageSize, sort, order } = parsed.data;
  const result = await getIssues(workspace.id, { query: q, status, page, pageSize, sort, order });
  return <main className="app-content"><div className="page-title-row"><div><div className="eyebrow" style={{ fontSize: 12 }}><span className="eyebrow-dot" /> Work tracker</div><h1 style={{ marginTop: 8 }}>Issues</h1><p>Search, sort, and keep the next step clear.</p></div><Link className="button button-primary" href={`/app/${slug}/issues/new`}><Plus size={13} /> New issue</Link></div>
    <section className="panel"><form className="issue-toolbar" action={`/app/${slug}/issues`}><label className="search-box"><Search size={13} /><input aria-label="Search issues" name="q" defaultValue={q} placeholder="Search issues…" /></label><div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><select aria-label="Filter by status" name="status" className="filter-select" defaultValue={status ?? "ALL"}><option value="ALL">All statuses</option>{Object.entries(titles).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><select aria-label="Sort issues" name="sort" className="filter-select" defaultValue={sort}><option value="updated">Recently updated</option><option value="created">Date created</option><option value="priority">Priority</option><option value="title">Title</option></select><select aria-label="Sort direction" name="order" className="filter-select" defaultValue={order}><option value="desc">Descending</option><option value="asc">Ascending</option></select><button className="button" style={{ minHeight: 35 }}>Apply</button></div></form>
      <div className="table-scroll"><table className="issue-table"><thead><tr><th>Issue</th><th>Status</th><th>Priority</th><th>Assignee</th><th>Created</th><th>Updated</th></tr></thead><tbody>{result.items.map((issue) => <tr key={issue.id}><td><Link href={`/app/${slug}/issues/${issue.id}`} className="issue-title"><span className="issue-key">{issue.key}</span>{issue.title}</Link></td><td><QuickStatus slug={slug} issueId={issue.id} issueKey={issue.key} status={issue.status} /></td><td><span className={issue.priority === "URGENT" ? "badge badge-urgent" : "badge"}>{issue.priority.toLowerCase()}</span></td><td>{issue.assignee?.name ?? issue.assignee?.email ?? "Unassigned"}</td><td>{new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(issue.createdAt)}</td><td>{new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(issue.updatedAt)}</td></tr>)}</tbody></table></div>
      {!result.items.length && <div style={{ textAlign: "center", padding: "47px 15px" }}><h2 style={{ fontSize: 14 }}>No issues found</h2><p style={{ color: "#59675e", fontSize: 12 }}>Try a different search or create a new issue.</p></div>}
      <div className="table-footer"><span>{result.total} issue{result.total === 1 ? "" : "s"} · Page {result.page} of {result.pages}</span><nav className="pagination" aria-label="Issue pages">{page > 1 && <Link href={`/app/${slug}/issues?${new URLSearchParams({ ...(q ? { q } : {}), ...(status ? { status } : {}), sort, order, page: String(page - 1), pageSize: String(pageSize) })}`} aria-label="Previous page">‹</Link>}<span className="active" aria-current="page">{page}</span>{page < result.pages && <Link href={`/app/${slug}/issues?${new URLSearchParams({ ...(q ? { q } : {}), ...(status ? { status } : {}), sort, order, page: String(page + 1), pageSize: String(pageSize) })}`} aria-label="Next page">›</Link>}</nav></div>
    </section></main>;
}
