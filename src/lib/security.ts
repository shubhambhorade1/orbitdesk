import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { constantTimeEqual } from "@/lib/constant-time";

export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export { constantTimeEqual };
