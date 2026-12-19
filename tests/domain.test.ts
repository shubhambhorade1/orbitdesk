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
  const timestamp = "1797700000";
  const nonce = "random_nonce_for_test_123";
  it("creates a stable SHA-256 HMAC signature", () => expect(signWebhookPayload("secret", timestamp, nonce, body)).toBe(signWebhookPayload("secret", timestamp, nonce, body)));
  it("accepts the correct signature", () => expect(verifyWebhookPayload("secret", timestamp, nonce, body, signWebhookPayload("secret", timestamp, nonce, body))).toBe(true));
  it("rejects a signature for a different body", () => expect(verifyWebhookPayload("secret", timestamp, nonce, `${body} `, signWebhookPayload("secret", timestamp, nonce, body))).toBe(false));
  it("rejects a signature from a different secret", () => expect(verifyWebhookPayload("other", timestamp, nonce, body, signWebhookPayload("secret", timestamp, nonce, body))).toBe(false));
});
