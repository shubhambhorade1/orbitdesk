import { AppSidebar, AppTopbar } from "@/components/app-sidebar";
import { requireWorkspace } from "@/lib/dal";
import { connection } from "next/server";

export const instant = false;

export default async function WorkspaceLayout({ children, params }: Readonly<{ children: React.ReactNode; params: Promise<{ workspace: string }> }>) {
  await connection();
  const { workspace: slug } = await params;
  const { user, workspace, membership } = await requireWorkspace(slug);
  return <div className="app-shell"><AppSidebar slug={slug} name={workspace.name} userName={user.name ?? user.email ?? "Member"} userEmail={user.email ?? ""} role={membership.role} /><div className="app-main"><AppTopbar workspaceName={workspace.name} page="" />{children}</div></div>;
}
