import { createHmac } from "node:crypto";
import { constantTimeEqual } from "@/lib/constant-time";

export function signWebhookPayload(secret: string, timestamp: string, nonce: string, rawBody: string) {
  return createHmac("sha256", secret).update(`${timestamp}.${nonce}.${rawBody}`).digest("hex");
}

export function verifyWebhookPayload(secret: string, timestamp: string, nonce: string, rawBody: string, signature: string) {
  return constantTimeEqual(signature, signWebhookPayload(secret, timestamp, nonce, rawBody));
}
