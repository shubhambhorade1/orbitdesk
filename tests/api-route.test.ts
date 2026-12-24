import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/lib/dal", () => ({ authorizeApiKey: vi.fn(), getIssues: vi.fn() }));
vi.mock("@/lib/domain/issues", () => ({ createIssue: vi.fn() }));
vi.mock("@/lib/rate-limit", () => ({ rateLimit: vi.fn().mockResolvedValue({ allowed: true, remaining: 59, resetAt: Date.now() + 60_000 }) }));
vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }));

import { authorizeApiKey, getIssues } from "@/lib/dal";
import { createIssue } from "@/lib/domain/issues";
import { GET, POST } from "@/app/api/v1/workspaces/[workspace]/issues/route";

const access = { workspace: { id: "ws_1", slug: "acme", name: "Acme", createdAt: new Date(), updatedAt: new Date() }, apiKeyId: "key_1" };
const params = Promise.resolve({ workspace: "acme" });

describe("versioned issues route", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns 401 without an API key", async () => {
    vi.mocked(authorizeApiKey).mockResolvedValue({ error: "invalid" });
    const response = await GET(new NextRequest("http://localhost/api/v1/workspaces/acme/issues"), { params });
    expect(response.status).toBe(401);
  });

  it("returns 403 when a key belongs to another workspace", async () => {
    vi.mocked(authorizeApiKey).mockResolvedValue({ error: "forbidden" });
    const response = await GET(new NextRequest("http://localhost/api/v1/workspaces/acme/issues", { headers: { authorization: "Bearer test" } }), { params });
    expect(response.status).toBe(403);
  });

  it("returns 422 for invalid query parameters", async () => {
    vi.mocked(authorizeApiKey).mockResolvedValue(access);
    const response = await GET(new NextRequest("http://localhost/api/v1/workspaces/acme/issues?page=0", { headers: { authorization: "Bearer test" } }), { params });
    expect(response.status).toBe(422);
  });

  it("lists only data in the authorized workspace", async () => {
    vi.mocked(authorizeApiKey).mockResolvedValue(access);
    vi.mocked(getIssues).mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20, pages: 1 });
    const response = await GET(new NextRequest("http://localhost/api/v1/workspaces/acme/issues", { headers: { authorization: "Bearer test" } }), { params });
    expect(response.status).toBe(200);
    expect(getIssues).toHaveBeenCalledWith("ws_1", expect.objectContaining({ page: 1 }));
  });

  it("returns 422 for invalid create bodies", async () => {
    vi.mocked(authorizeApiKey).mockResolvedValue(access);
    const response = await POST(new NextRequest("http://localhost/api/v1/workspaces/acme/issues", { method: "POST", headers: { authorization: "Bearer test", "content-type": "application/json" }, body: JSON.stringify({ title: "x" }) }), { params });
    expect(response.status).toBe(422);
  });

  it("creates an issue with the authenticated workspace scope", async () => {
    vi.mocked(authorizeApiKey).mockResolvedValue(access);
    vi.mocked(createIssue).mockResolvedValue({ id: "issue_1", key: "ACME-001" } as never);
    const response = await POST(new NextRequest("http://localhost/api/v1/workspaces/acme/issues", { method: "POST", headers: { authorization: "Bearer test", "content-type": "application/json" }, body: JSON.stringify({ title: "Build API route" }) }), { params });
    expect(response.status).toBe(201);
    expect(createIssue).toHaveBeenCalledWith(expect.objectContaining({ workspaceId: "ws_1", reporterId: "api:key_1" }));
  });
});
