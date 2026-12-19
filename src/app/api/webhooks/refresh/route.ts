import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { applyWebhookIssueStatus } from "@/lib/domain/issues";
import { verifyWebhookPayload } from "@/lib/webhook-signature";
import { consumeWebhookNonce, rateLimitForRequest } from "@/lib/rate-limit";
import { getWorkspaceIdBySlug } from "@/lib/dal";
import { revalidateTag } from "next/cache";

const payloadSchema = z.object({ workspaceSlug: z.string().min(1).max(80), issueId: z.string().min(1), status: z.enum(["BACKLOG", "TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"]) });

export async function POST(request: NextRequest) {
  const limit = await rateLimitForRequest(request, "webhook", 30);
  if (!limit.allowed) return NextResponse.json({ error: "Rate limit exceeded." }, { status: 429, headers: { "Retry-After": String(Math.ceil((limit.resetAt - Date.now()) / 1000)) } });
  const secret = process.env.WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "Webhook is not configured." }, { status: 503 });
  const raw = await request.text();
  const timestamp = request.headers.get("x-orbit-timestamp") ?? "";
  const nonce = request.headers.get("x-orbit-nonce") ?? "";
  const provided = request.headers.get("x-orbit-signature") ?? "";
  if (!/^\d{10}$/.test(timestamp) || !/^[A-Za-z0-9_-]{16,128}$/.test(nonce)) return NextResponse.json({ error: "Timestamp or nonce is invalid." }, { status: 401 });
  const age = Date.now() - Number(timestamp) * 1000;
  if (Math.abs(age) > 5 * 60 * 1000) return NextResponse.json({ error: "Webhook timestamp is outside the five-minute window." }, { status: 401 });
  if (!verifyWebhookPayload(secret, timestamp, nonce, raw, provided)) return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
  const nonceAccepted = await consumeWebhookNonce(nonce, 300);
  if (nonceAccepted === null) return NextResponse.json({ error: "Replay protection is unavailable." }, { status: 503 });
  if (!nonceAccepted) return NextResponse.json({ error: "Webhook nonce has already been used." }, { status: 409 });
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
