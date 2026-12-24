import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { constantTimeEqual } from "@/lib/constant-time";

export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function safeReturnPath(candidate: unknown, fallback = "/app", appOrigin = process.env.APP_URL ?? "http://localhost:3000") {
  if (typeof candidate !== "string" || !candidate.startsWith("/") || candidate.startsWith("//")) return fallback;
  try {
    const base = new URL(appOrigin);
    const target = new URL(candidate, base);
    if (target.origin !== base.origin || target.username || target.password) return fallback;
    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    return fallback;
  }
}

export { constantTimeEqual };
