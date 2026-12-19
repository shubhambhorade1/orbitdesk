export function buildIssueKey(workspaceSlug: string, sequence: number) {
  const prefix = workspaceSlug.replace(/[^a-z0-9]/gi, "").slice(0, 4).toUpperCase() || "ORB";
  return `${prefix}-${String(sequence).padStart(3, "0")}`;
}
