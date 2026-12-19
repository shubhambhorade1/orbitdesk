import { describe, expect, it } from "vitest";
import { buildIssueKey } from "@/lib/issue-key";
import { signWebhookPayload, verifyWebhookPayload } from "@/lib/webhook-signature";

describe("issue key generation", () => {
  it("uses workspace prefix and a padded sequence", () => expect(buildIssueKey("orbit-studio", 4)).toBe("ORBI-004"));
  it("keeps sequences longer than three digits", () => expect(buildIssueKey("north", 1204)).toBe("NORT-1204"));
  it("falls back to ORB if a slug has no letters or numbers", () => expect(buildIssueKey("---", 1)).toBe("ORB-001"));
});

describe("webhook signature validation", () => {
  const body = '{"workspaceSlug":"acme","issueId":"issue_1","status":"DONE"}';
  it("creates a stable SHA-256 HMAC signature", () => expect(signWebhookPayload("secret", body)).toBe(signWebhookPayload("secret", body)));
  it("accepts the correct signature", () => expect(verifyWebhookPayload("secret", body, signWebhookPayload("secret", body))).toBe(true));
  it("rejects a signature for a different body", () => expect(verifyWebhookPayload("secret", `${body} `, signWebhookPayload("secret", body))).toBe(false));
  it("rejects a signature from a different secret", () => expect(verifyWebhookPayload("other", body, signWebhookPayload("secret", body))).toBe(false));
});
