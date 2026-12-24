import { z } from "zod";

export const issueStatusSchema = z.enum(["BACKLOG", "TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"]);
export const issuePrioritySchema = z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]);
const issueListStatusSchema = z.union([issueStatusSchema, z.literal("ALL")]);

export const issueListQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  status: issueListStatusSchema.optional(),
  sort: z.enum(["updated", "created", "priority", "title"]).default("updated"),
  order: z.enum(["asc", "desc"]).default("desc"),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
});

export const apiIssueListQuerySchema = issueListQuerySchema.extend({
  status: issueStatusSchema.optional(),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const createIssueSchema = z.object({
  title: z.string().trim().min(3, "Use at least 3 characters.").max(120, "Keep the title under 120 characters."),
  description: z.string().trim().max(4000, "Keep the description under 4,000 characters.").optional().or(z.literal("")),
  status: issueStatusSchema.default("TODO"),
  priority: issuePrioritySchema.default("MEDIUM"),
  assigneeId: z.string().max(80).optional().or(z.literal("")),
  dueDate: z.iso.date().optional().or(z.literal("")),
});

export const updateIssueSchema = createIssueSchema.extend({
  issueId: z.string().min(1),
});

export const inviteSchema = z.object({
  email: z.string().trim().pipe(z.email("Enter a valid email address.")).transform((value) => value.toLowerCase()),
  role: z.enum(["ADMIN", "MEMBER"]).default("MEMBER"),
});

export const createWorkspaceSchema = z.object({
  name: z.string().trim().min(2, "Workspace name must be at least 2 characters.").max(60),
});

export const apiKeySchema = z.object({ name: z.string().trim().min(2, "Enter a key name between 2 and 48 characters.").max(48) });
export const deleteIssueSchema = z.object({ workspaceSlug: z.string().min(1).max(80), issueId: z.string().min(1).max(80) });
export const revokeApiKeySchema = z.object({ workspaceSlug: z.string().min(1).max(80), keyId: z.string().min(1).max(80) });
export const membershipActionSchema = z.object({ workspaceSlug: z.string().min(1).max(80), membershipId: z.string().min(1).max(80) });
export const changeMemberRoleSchema = membershipActionSchema.extend({ role: z.enum(["ADMIN", "MEMBER"]) });
export const revokeInvitationSchema = z.object({ workspaceSlug: z.string().min(1).max(80), invitationId: z.string().min(1).max(80) });
export const quickIssueStatusSchema = z.object({ workspaceSlug: z.string().min(1).max(80), issueId: z.string().min(1).max(80), status: issueStatusSchema });
export const invitationTokenSchema = z.string().min(32).max(100);

export const apiIssueSchema = createIssueSchema.extend({
  title: z.string().trim().min(3).max(120),
});

export type ActionState = { ok: boolean; message?: string; errors?: Record<string, string[]>; data?: Record<string, string> };

export function fieldErrors(error: z.ZodError): Record<string, string[]> {
  return error.issues.reduce<Record<string, string[]>>((result, issue) => {
    const key = String(issue.path[0] ?? "form");
    result[key] ??= [];
    result[key].push(issue.message);
    return result;
  }, {});
}
