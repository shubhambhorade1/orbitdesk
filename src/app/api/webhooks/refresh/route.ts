import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { applyWebhookIssueStatus } from "@/lib/domain/issues";
import { verifyWebhookPayload } from "@/lib/webhook-signature";
import { rateLimitForRequest } from "@/lib/rate-limit";
import { getWorkspaceIdBySlug } from "@/lib/dal";
import { revalidateTag } from "next/cache";

const payloadSchema = z.object({ workspaceSlug: z.string().min(1).max(80), issueId: z.string().min(1), status: z.enum(["BACKLOG", "TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"]) });

export async function POST(request: NextRequest) {
  const limit = rateLimitForRequest(request, "webhook", 30);
  if (!limit.allowed) return NextResponse.json({ error: "Rate limit exceeded." }, { status: 429 });
  const secret = process.env.WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "Webhook is not configured." }, { status: 503 });
  const raw = await request.text();
  const provided = request.headers.get("x-orbit-signature") ?? "";
  if (!verifyWebhookPayload(secret, raw, provided)) return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
  let body: unknown;
  try { body = JSON.parse(raw); } catch { return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 422 }); }
  const parsed = payloadSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Validation failed.", issues: parsed.error.issues }, { status: 422 });
  const workspace = await getWorkspaceIdBySlug(parsed.data.workspaceSlug);
  if (!workspace) return NextResponse.json({ error: "Workspace not found." }, { status: 404 });
  const updated = await applyWebhookIssueStatus({ workspaceId: workspace.id, issueId: parsed.data.issueId, status: parsed.data.status });
  if (!updated) return NextResponse.json({ error: "Issue not found." }, { status: 404 });
  revalidateTag(`workspace:${workspace.id}:issues`, "max");
  return NextResponse.json({ ok: true, updated: 1 });
}
