"use client";

import { useOptimistic, useTransition } from "react";
import { useRouter } from "next/navigation";
import { quickUpdateIssueStatusAction } from "@/actions/issues";

const names: Record<string, string> = { BACKLOG: "Backlog", TODO: "To do", IN_PROGRESS: "In progress", IN_REVIEW: "In review", DONE: "Done" };
const classes: Record<string, string> = { BACKLOG: "badge", TODO: "badge", IN_PROGRESS: "badge badge-progress", IN_REVIEW: "badge badge-review", DONE: "badge badge-done" };

export function QuickStatus({ slug, issueId, issueKey, status }: { slug: string; issueId: string; issueKey: string; status: string }) {
  const [optimisticStatus, setOptimisticStatus] = useOptimistic(status);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  return <select aria-label={`Update status for ${issueKey}`} className={`${classes[optimisticStatus]} quick-status`} value={optimisticStatus} disabled={pending} onChange={(event) => {
    const next = event.target.value;
    startTransition(async () => {
      setOptimisticStatus(next);
      const result = await quickUpdateIssueStatusAction(slug, issueId, next);
      if (!result.ok) setOptimisticStatus(status);
      else router.refresh();
    });
  }}>{Object.entries(names).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>;
}
