import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import RequestForm from "./RequestForm";

describe("RequestForm", () => {
  const requesterUser = {
    user_id: 2,
    name: "Ram",
    email: "ram@gmail.com",
    role: "user",
  };

  const leadUser = {
    user_id: 1,
    name: "John",
    email: "john@gmail.com",
    role: "admin",
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("displays assigned projects for requester, populates lead, and submits project_id", async () => {
    const setRequests = vi.fn();
    const onClose = vi.fn();

    globalThis.fetch = vi.fn((url, opts = {}) => {
      if (String(url).endsWith("/users/2/projects")) {
        expect(opts.headers["X-User-Id"]).toBe("2");
        return Promise.resolve({
          ok: true,
          json: async () => [
            {
              project_id: 10,
              project_name: "Billing Portal",
              project_lead: 1,
              project_lead_name: "John",
            },
          ],
        });
      }
      if (String(url).endsWith("/requests") && opts.method === "POST") {
        const body = JSON.parse(opts.body);
        expect(body.project_id).toBe(10);
        expect(body.project_name).toBe("Billing Portal");
        expect(body.project_lead).toBe("John");
        expect(body.created_by).toBe(2);
        return Promise.resolve({
          ok: true,
          json: async () => ({ request_id: 55, ...body, status: "Pending" }),
        });
      }
      return Promise.resolve({ ok: true, json: async () => [] });
    });

    render(
      <RequestForm
        requests={[]}
        setRequests={setRequests}
        user={requesterUser}
        onClose={onClose}
      />
    );

    const projectSelect = await screen.findByLabelText("Project Name");
    await waitFor(() => {
      expect(screen.getByRole("option", { name: "Billing Portal" })).toBeInTheDocument();
    });

    fireEvent.change(projectSelect, { target: { value: "10" } });
    expect(screen.getByLabelText("Project Lead")).toHaveValue("John");

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "ram@gmail.com" },
    });
    fireEvent.change(screen.getByLabelText("Priority Level"), {
      target: { value: "High" },
    });
    fireEvent.change(screen.getByLabelText("Testing Type"), {
      target: { value: "Functional Testing" },
    });
    fireEvent.change(screen.getByLabelText("Target Testing Deadline"), {
      target: { value: "2026-12-31" },
    });
    fireEvent.change(screen.getByLabelText("Test Requirements Description"), {
      target: { value: "Verify checkout workflow" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Submit Request" }));

    await waitFor(() => {
      expect(setRequests).toHaveBeenCalledTimes(1);
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  it("displays assigned projects for team lead accounts", async () => {
    globalThis.fetch = vi.fn(() =>
      Promise.resolve({
        ok: true,
        json: async () => [
          {
            project_id: 11,
            project_name: "Lead Project",
            project_lead: 1,
            project_lead_name: "John",
          },
        ],
      })
    );

    render(
      <RequestForm
        requests={[]}
        setRequests={vi.fn()}
        user={leadUser}
        onClose={vi.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole("option", { name: "Lead Project" })).toBeInTheDocument();
    });
    fireEvent.change(screen.getByLabelText("Project Name"), {
      target: { value: "11" },
    });
    expect(screen.getByLabelText("Project Lead")).toHaveValue("John");
  });

  it("shows empty message and disables submit when user has no assigned projects", async () => {
    globalThis.fetch = vi.fn(() =>
      Promise.resolve({
        ok: true,
        json: async () => [],
      })
    );

    render(
      <RequestForm
        requests={[]}
        setRequests={vi.fn()}
        user={requesterUser}
        onClose={vi.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(
        "No projects assigned to your account."
      );
    });

    expect(screen.getByRole("button", { name: "Submit Request" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeEnabled();
  });

  it("preserves entered fields and keeps modal open when submission fails", async () => {
    const onClose = vi.fn();
    globalThis.fetch = vi.fn((url, opts = {}) => {
      if (String(url).endsWith("/users/2/projects")) {
        return Promise.resolve({
          ok: true,
          json: async () => [
            {
              project_id: 10,
              project_name: "Billing Portal",
              project_lead: 1,
              project_lead_name: "John",
            },
          ],
        });
      }
      if (String(url).endsWith("/requests") && opts.method === "POST") {
        return Promise.resolve({
          ok: false,
          json: async () => ({ detail: "Server error" }),
        });
      }
      return Promise.resolve({ ok: true, json: async () => [] });
    });

    render(
      <RequestForm
        requests={[]}
        setRequests={vi.fn()}
        user={requesterUser}
        onClose={onClose}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole("option", { name: "Billing Portal" })).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText("Project Name"), {
      target: { value: "10" },
    });
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "ram@gmail.com" },
    });
    fireEvent.change(screen.getByLabelText("Priority Level"), {
      target: { value: "Medium" },
    });
    fireEvent.change(screen.getByLabelText("Testing Type"), {
      target: { value: "Security Testing" },
    });
    fireEvent.change(screen.getByLabelText("Target Testing Deadline"), {
      target: { value: "2026-12-31" },
    });
    fireEvent.change(screen.getByLabelText("Test Requirements Description"), {
      target: { value: "Keep this input on error" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Submit Request" }));

    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledTimes(2);
    });

    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Test Requirements Description")).toHaveValue(
      "Keep this input on error"
    );
  });
});
