import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { authorizeApiKey, getIssues } from "@/lib/dal";
import { apiIssueSchema } from "@/lib/validation";
import { createIssue } from "@/lib/domain/issues";
import { rateLimit } from "@/lib/rate-limit";
import { revalidateTag } from "next/cache";

const listQuery = z.object({ q: z.string().trim().max(120).optional(), status: z.enum(["BACKLOG", "TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"]).optional(), sort: z.enum(["updated", "created", "priority", "title"]).default("updated"), order: z.enum(["asc", "desc"]).default("desc"), page: z.coerce.number().int().min(1).max(1000).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(20) });

async function authorize(request: NextRequest, slug: string) {
  const result = await authorizeApiKey(request, slug);
  if ("error" in result) return { response: NextResponse.json({ error: result.error === "forbidden" ? "API key belongs to another workspace." : "A valid API key is required." }, { status: result.error === "forbidden" ? 403 : 401 }) };
  const limit = rateLimit(`api:${result.apiKeyId}`, Number(process.env.RATE_LIMIT_PER_MINUTE) || 60);
  if (!limit.allowed) return { response: NextResponse.json({ error: "Rate limit exceeded." }, { status: 429, headers: { "Retry-After": String(Math.ceil((limit.resetAt - Date.now()) / 1000)) } }) };
  return { access: result };
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ workspace: string }> }) {
  const { workspace: slug } = await params;
  const auth = await authorize(request, slug);
  if (auth.response) return auth.response;
  const parsed = listQuery.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) return NextResponse.json({ error: "Invalid query parameters.", issues: parsed.error.issues }, { status: 422 });
  const result = await getIssues(auth.access.workspace.id, parsed.data);
  return NextResponse.json({ data: result.items, pagination: { total: result.total, page: result.page, pageSize: result.pageSize, pages: result.pages } });
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ workspace: string }> }) {
  const { workspace: slug } = await params;
  const auth = await authorize(request, slug);
  if (auth.response) return auth.response;
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 422 }); }
  const parsed = apiIssueSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Validation failed.", issues: parsed.error.issues }, { status: 422 });
  const issue = await createIssue({ workspaceId: auth.access.workspace.id, title: parsed.data.title, description: parsed.data.description || undefined, status: parsed.data.status, priority: parsed.data.priority, dueDate: parsed.data.dueDate ? new Date(`${parsed.data.dueDate}T00:00:00.000Z`) : undefined, reporterId: `api:${auth.access.apiKeyId}` });
  revalidateTag(`workspace:${auth.access.workspace.id}:issues`, "max");
  return NextResponse.json({ data: issue }, { status: 201 });
}
