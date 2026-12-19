import { describe, expect, it } from "vitest";
import { roleAllowed } from "@/lib/roles";

describe("workspace role checks", () => {
  it("allows OWNER in an owner-only action", () => expect(roleAllowed("OWNER", ["OWNER"])).toBe(true));
  it("denies ADMIN in an owner-only action", () => expect(roleAllowed("ADMIN", ["OWNER"])).toBe(false));
  it("denies MEMBER in an owner-only action", () => expect(roleAllowed("MEMBER", ["OWNER"])).toBe(false));
  it("allows ADMIN to view audit records", () => expect(roleAllowed("ADMIN", ["OWNER", "ADMIN"])).toBe(true));
  it("allows OWNER to view audit records", () => expect(roleAllowed("OWNER", ["OWNER", "ADMIN"])).toBe(true));
  it("denies MEMBER from audit records", () => expect(roleAllowed("MEMBER", ["OWNER", "ADMIN"])).toBe(false));
});
