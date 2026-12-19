import { describe, expect, it } from "vitest";
import { apiIssueSchema, createIssueSchema, createWorkspaceSchema, inviteSchema, updateIssueSchema } from "@/lib/validation";

const validIssue = { title: "Review onboarding flow", description: "Check the new welcome screen.", status: "TODO", priority: "MEDIUM", dueDate: "2026-12-31" };

describe("createIssueSchema", () => {
  it.each(["BACKLOG", "TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"])("accepts status %s", (status) => {
    expect(createIssueSchema.safeParse({ ...validIssue, status }).success).toBe(true);
  });
  it("accepts a valid issue", () => expect(createIssueSchema.safeParse(validIssue).success).toBe(true));
  it("trims the title", () => expect(createIssueSchema.parse({ ...validIssue, title: "  Fix search  " }).title).toBe("Fix search"));
  it("rejects a title that is too short", () => expect(createIssueSchema.safeParse({ ...validIssue, title: "ok" }).success).toBe(false));
  it("rejects a title that is too long", () => expect(createIssueSchema.safeParse({ ...validIssue, title: "x".repeat(121) }).success).toBe(false));
  it("accepts an empty optional description", () => expect(createIssueSchema.safeParse({ ...validIssue, description: "" }).success).toBe(true));
  it("rejects an unknown status", () => expect(createIssueSchema.safeParse({ ...validIssue, status: "BLOCKED" }).success).toBe(false));
  it("rejects an invalid calendar date", () => expect(createIssueSchema.safeParse({ ...validIssue, dueDate: "2026-02-30" }).success).toBe(false));
  it("rejects an invalid priority", () => expect(createIssueSchema.safeParse({ ...validIssue, priority: "P0" }).success).toBe(false));
});

describe("API issue schema", () => {
  it("accepts a create request without optional fields", () => expect(apiIssueSchema.safeParse({ title: "Add bulk update" }).success).toBe(true));
  it("rejects a missing title", () => expect(apiIssueSchema.safeParse({ priority: "HIGH" }).success).toBe(false));
  it("rejects descriptions over the limit", () => expect(apiIssueSchema.safeParse({ title: "Valid title", description: "x".repeat(4001) }).success).toBe(false));
});

describe("inviteSchema", () => {
  it("normalizes the invite email", () => expect(inviteSchema.parse({ email: "  PERSON@EXAMPLE.COM " }).email).toBe("person@example.com"));
  it("rejects malformed email addresses", () => expect(inviteSchema.safeParse({ email: "not-an-email" }).success).toBe(false));
  it("defaults invite role to MEMBER", () => expect(inviteSchema.parse({ email: "person@example.com" }).role).toBe("MEMBER"));
  it("accepts an ADMIN invite", () => expect(inviteSchema.parse({ email: "admin@example.com", role: "ADMIN" }).role).toBe("ADMIN"));
  it("rejects OWNER as an invite role", () => expect(inviteSchema.safeParse({ email: "admin@example.com", role: "OWNER" }).success).toBe(false));
});

describe("createWorkspaceSchema", () => {
  it("accepts and trims a name", () => expect(createWorkspaceSchema.parse({ name: "  Studio  " }).name).toBe("Studio"));
  it("rejects a one-character name", () => expect(createWorkspaceSchema.safeParse({ name: "A" }).success).toBe(false));
  it("rejects a name longer than 60 characters", () => expect(createWorkspaceSchema.safeParse({ name: "x".repeat(61) }).success).toBe(false));
});

describe("updateIssueSchema", () => {
  it("requires the issue identifier", () => expect(updateIssueSchema.safeParse(validIssue).success).toBe(false));
  it("accepts an issue identifier", () => expect(updateIssueSchema.safeParse({ ...validIssue, issueId: "issue_1" }).success).toBe(true));
});
