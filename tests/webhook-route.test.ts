import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/lib/domain/issues", () => ({ applyWebhookIssueStatus: vi.fn() }));
vi.mock("@/lib/dal", () => ({ getWorkspaceIdBySlug: vi.fn() }));
vi.mock("@/lib/rate-limit", () => ({ rateLimitForRequest: vi.fn(), consumeWebhookNonce: vi.fn() }));
vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }));

import { POST } from "@/app/api/webhooks/refresh/route";
import { applyWebhookIssueStatus } from "@/lib/domain/issues";
import { getWorkspaceIdBySlug } from "@/lib/dal";
import { consumeWebhookNonce, rateLimitForRequest } from "@/lib/rate-limit";
import { signWebhookPayload } from "@/lib/webhook-signature";

const secret = "test-webhook-secret";
const body = JSON.stringify({ workspaceSlug: "acme", issueId: "issue_1", status: "DONE" });
const nonce = "unique_nonce_value_123456";

function request(timestamp = String(Math.floor(Date.now() / 1000)), raw = body) {
  return new NextRequest("http://localhost/api/webhooks/refresh", {
    method: "POST",
    headers: {
      "x-orbit-timestamp": timestamp,
      "x-orbit-nonce": nonce,
      "x-orbit-signature": signWebhookPayload(secret, timestamp, nonce, raw),
    },
    body: raw,
  });
}

describe("signed webhook route", () => {
  beforeEach(() => {
    vi.stubEnv("WEBHOOK_SECRET", secret);
    vi.mocked(rateLimitForRequest).mockResolvedValue({ allowed: true, remaining: 29, resetAt: Date.now() + 60_000 });
    vi.mocked(consumeWebhookNonce).mockResolvedValue(true);
    vi.mocked(getWorkspaceIdBySlug).mockResolvedValue({ id: "ws_1" });
    vi.mocked(applyWebhookIssueStatus).mockResolvedValue(true);
  });

  it("rejects timestamps older than five minutes", async () => {
    const stale = String(Math.floor(Date.now() / 1000) - 301);
    const response = await POST(request(stale));
    expect(response.status).toBe(401);
    expect(consumeWebhookNonce).not.toHaveBeenCalled();
  });

  it("rejects invalid signatures", async () => {
    const signed = request();
    const headers = new Headers(signed.headers);
    headers.set("x-orbit-signature", "0".repeat(64));
    const response = await POST(new NextRequest(signed.url, { method: "POST", headers, body }));
    expect(response.status).toBe(401);
  });

  it("rejects a replayed nonce", async () => {
    vi.mocked(consumeWebhookNonce).mockResolvedValue(false);
    const response = await POST(request());
    expect(response.status).toBe(409);
    expect(applyWebhookIssueStatus).not.toHaveBeenCalled();
  });

  it("applies a fresh, valid event", async () => {
    const response = await POST(request());
    expect(response.status).toBe(200);
    expect(consumeWebhookNonce).toHaveBeenCalledWith(nonce, 300);
    expect(applyWebhookIssueStatus).toHaveBeenCalledWith({ workspaceId: "ws_1", issueId: "issue_1", status: "DONE" });
  });

  it("fails closed if replay protection is unavailable", async () => {
    vi.mocked(consumeWebhookNonce).mockResolvedValue(null);
    const response = await POST(request());
    expect(response.status).toBe(503);
  });
});
