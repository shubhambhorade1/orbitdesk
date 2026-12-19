import { createHmac } from "node:crypto";
import { constantTimeEqual } from "@/lib/constant-time";

export function signWebhookPayload(secret: string, rawBody: string) {
  return createHmac("sha256", secret).update(rawBody).digest("hex");
}

export function verifyWebhookPayload(secret: string, rawBody: string, signature: string) {
  return constantTimeEqual(signature, signWebhookPayload(secret, rawBody));
}
