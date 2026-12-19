import { describe, expect, it } from "vitest";
import { vi } from "vitest";
vi.mock("server-only", () => ({}));
import { safeReturnPath } from "@/lib/security";

describe("login callback destinations", () => {
  const origin = "https://orbitdesk.example";
  it("keeps a same-origin path with query parameters", () => expect(safeReturnPath("/app/acme?tab=issues", "/app", origin)).toBe("/app/acme?tab=issues"));
  it("rejects protocol-relative destinations", () => expect(safeReturnPath("//evil.example", "/app", origin)).toBe("/app"));
  it("rejects backslash authority forms", () => expect(safeReturnPath("/\\evil.example", "/app", origin)).toBe("/app"));
  it("rejects external absolute URLs", () => expect(safeReturnPath("https://evil.example", "/app", origin)).toBe("/app"));
});
