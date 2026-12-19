// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/actions/issues", () => ({ quickUpdateIssueStatusAction: vi.fn() }));

import { QuickStatus } from "@/components/quick-status";

describe("QuickStatus component", () => {
  it("renders the current state and accessible choices", () => {
    render(<QuickStatus slug="acme" issueId="issue_1" issueKey="ACME-001" status="TODO" />);
    expect(screen.getByRole("combobox", { name: "Update status for ACME-001" })).toHaveValue("TODO");
    expect(screen.getByRole("option", { name: "In progress" })).toBeInTheDocument();
  });
});
