import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import AdminPortal from "./pages/AdminPortal";
import TesterPortal from "./pages/TesterPortal";
import AssignTesterModal from "./AssignTesterModal";
import Configuration from "./Configuration";

describe("Tester Assignment, Permissions, and Dashboard Sync", () => {
  const adminUser = {
    user_id: 1,
    name: "John",
    email: "john@gmail.com",
    role: "admin",
  };

  const testerUser = {
    user_id: 3,
    name: "Priya",
    email: "priya@gmail.com",
    role: "tester",
  };

  const initialRequests = [
    {
      request_id: 10,
      project_id: 2,
      project_name: "Asset Management System",
      project_lead: "Ram",
      email: "ram@gmail.com",
      priority: "High",
      testing_type: "Functional Testing",
      description: "Verify asset checkout flow",
      deadline: "2026-12-30",
      status: "Pending",
      created_by: 2,
      created_by_name: "Ram",
      assigned_tester_id: null,
      assigned_tester_name: null,
      assigned_tester_email: null,
      testing_results: null,
    },
    {
      request_id: 11,
      project_id: 2,
      project_name: "Asset Management System",
      project_lead: "Ram",
      email: "alice@gmail.com",
      priority: "Medium",
      testing_type: "Security Testing",
      description: "Verify RBAC checks",
      deadline: "2026-12-31",
      status: "Assigned",
      created_by: 4,
      created_by_name: "Alice",
      assigned_tester_id: 99,
      assigned_tester_name: "Other Tester",
      assigned_tester_email: "other@gmail.com",
      testing_results: null,
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("allows Admin to view eligible testers, assign a tester, and filter requests", async () => {
    const setRequests = vi.fn();
    const refreshRequests = vi.fn();

    globalThis.fetch = vi.fn((url, opts = {}) => {
      const target = String(url);
      if (target.endsWith("/requests/10/eligible-testers")) {
        expect(opts.headers["X-User-Id"]).toBe("1");
        return Promise.resolve({
          ok: true,
          json: async () => [
            {
              user_id: 3,
              name: "Priya",
              email: "priya@gmail.com",
              active_workload: 0,
            },
          ],
        });
      }
      if (target.endsWith("/requests/10/history")) {
        return Promise.resolve({ ok: true, json: async () => [] });
      }
      if (target.endsWith("/requests/10/assign") && opts.method === "POST") {
        const body = JSON.parse(opts.body);
        expect(body.tester_id).toBe(3);
        return Promise.resolve({
          ok: true,
          json: async () => ({
            ...initialRequests[0],
            status: "Assigned",
            assigned_tester_id: 3,
            assigned_tester_name: "Priya",
            assigned_tester_email: "priya@gmail.com",
          }),
        });
      }
      return Promise.resolve({ ok: true, json: async () => [] });
    });

    render(
      <MemoryRouter initialEntries={["/admin/dashboard"]}>
        <Routes>
          <Route
            path="/admin/*"
            element={
              <AdminPortal
                user={adminUser}
                setUser={vi.fn()}
                requests={initialRequests}
                setRequests={setRequests}
                refreshRequests={refreshRequests}
                onLogout={vi.fn()}
              />
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(
      screen.getAllByText("Unassigned").length
    ).toBeGreaterThanOrEqual(2);
    expect(
      screen.getByRole("cell", { name: "Other Tester" })
    ).toBeInTheDocument();

    // Filter by Assigned Tester = Unassigned
    fireEvent.change(screen.getByLabelText("Assigned Tester"), {
      target: { value: "Unassigned" },
    });
    expect(
      screen.queryByRole("cell", { name: "Other Tester" })
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Reset Filters" }));
    expect(
      screen.getByRole("cell", { name: "Other Tester" })
    ).toBeInTheDocument();

    // Open Assign Tester modal for request #10
    fireEvent.click(
      screen.getByRole("button", { name: "Assign Tester for #10" })
    );

    await waitFor(() => {
      expect(
        screen.getByRole("option", { name: /Priya \(priya@gmail\.com\)/ })
      ).toBeInTheDocument();
    });

    const confirmBtn = screen.getByRole("button", {
      name: "Confirm Assignment",
    });
    expect(confirmBtn).toBeDisabled();

    fireEvent.change(screen.getByLabelText("Select Eligible Tester"), {
      target: { value: "3" },
    });
    expect(confirmBtn).toBeEnabled();
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(setRequests).toHaveBeenCalledTimes(1);
      expect(refreshRequests).toHaveBeenCalledTimes(1);
    });
  });

  it("separates Tester Assigned Requests from Project Requests and restricts execution permissions", async () => {
    const testerAssignedReq = {
      ...initialRequests[0],
      status: "Assigned",
      assigned_tester_id: 3,
      assigned_tester_name: "Priya",
      assigned_tester_email: "priya@gmail.com",
    };

    const setRequests = vi.fn();
    const refreshRequests = vi.fn();

    globalThis.fetch = vi.fn((url, opts = {}) => {
      const target = String(url);
      if (target.endsWith("/users/3/projects")) {
        return Promise.resolve({
          ok: true,
          json: async () => [
            {
              project_id: 2,
              project_name: "Asset Management System",
              project_lead: 2,
              project_lead_name: "Ram",
            },
          ],
        });
      }
      if (target.endsWith("/requests/10") && opts.method === "PUT") {
        const body = JSON.parse(opts.body);
        expect(opts.headers["X-User-Id"]).toBe("3");
        expect(body.status).toBe("In Progress");
        expect(body.testing_results).toBe("Started smoke execution");
        return Promise.resolve({
          ok: true,
          json: async () => ({
            ...testerAssignedReq,
            status: "In Progress",
            testing_results: "Started smoke execution",
          }),
        });
      }
      return Promise.resolve({ ok: true, json: async () => [] });
    });

    render(
      <MemoryRouter initialEntries={["/tester/dashboard"]}>
        <Routes>
          <Route
            path="/tester/*"
            element={
              <TesterPortal
                user={testerUser}
                requests={[testerAssignedReq, initialRequests[1]]}
                setRequests={setRequests}
                refreshRequests={refreshRequests}
                onLogout={vi.fn()}
              />
            }
          />
        </Routes>
      </MemoryRouter>
    );

    // My Assigned Requests tab shows only #10 (assigned to Priya), not #11 (assigned to Other Tester)
    expect(screen.getByText("My Assigned Requests (1)")).toBeInTheDocument();
    expect(
      screen.queryByRole("cell", { name: "Other Tester" })
    ).not.toBeInTheDocument();

    // Update status of #10 to In Progress
    fireEvent.click(screen.getByRole("button", { name: "Update Request #10" }));
    fireEvent.change(screen.getByLabelText("Status"), {
      target: { value: "In Progress" },
    });
    fireEvent.change(screen.getByLabelText("Testing Results / Evidence Notes"), {
      target: { value: "Started smoke execution" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(setRequests).toHaveBeenCalledTimes(1);
      expect(refreshRequests).toHaveBeenCalledTimes(1);
    });

    // Switch to Project Requests tab: shows both #10 and #11 read-only (no Update button)
    fireEvent.click(screen.getByText("Project Requests (2)"));
    expect(
      screen.getByRole("cell", { name: "Other Tester" })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Update Request #11" })
    ).not.toBeInTheDocument();

    // Switch to My Projects tab: displays assigned project
    await waitFor(() => {
      expect(screen.getByText("My Projects (1)")).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText("My Projects (1)"));
    expect(
      screen.getByRole("cell", { name: "Asset Management System" })
    ).toBeInTheDocument();
  });

  it("displays multiple eligible testers in AssignTesterModal and shows an error alert when API fails", async () => {
    globalThis.fetch = vi.fn((url) => {
      const target = String(url);
      if (target.endsWith("/requests/10/eligible-testers")) {
        return Promise.resolve({
          ok: true,
          json: async () => [
            { user_id: 3, name: "Priya", email: "priya@gmail.com", active_workload: 0 },
            { user_id: 6, name: "Arun", email: "arun@gmail.com", active_workload: 1 },
          ],
        });
      }
      return Promise.resolve({ ok: true, json: async () => [] });
    });

    const { unmount } = render(
      <AssignTesterModal
        request={initialRequests[0]}
        user={adminUser}
        onClose={vi.fn()}
        onAssigned={vi.fn()}
      />
    );

    await waitFor(() => {
      expect(
        screen.getByRole("option", { name: /Priya \(priya@gmail\.com\)/ })
      ).toBeInTheDocument();
      expect(
        screen.getByRole("option", { name: /Arun \(arun@gmail\.com\)/ })
      ).toBeInTheDocument();
    });
    unmount();

    // API failure shows error alert with Retry option, NOT empty tester message
    let attempt = 0;
    globalThis.fetch = vi.fn((url) => {
      if (String(url).endsWith("/requests/10/eligible-testers")) {
        attempt += 1;
        if (attempt === 1) {
          return Promise.resolve({
            ok: false,
            json: async () => ({ detail: "Backend authorization error" }),
          });
        }
        return Promise.resolve({
          ok: true,
          json: async () => [
            { user_id: 3, name: "Priya", email: "priya@gmail.com", active_workload: 0 },
          ],
        });
      }
      return Promise.resolve({ ok: true, json: async () => [] });
    });

    render(
      <AssignTesterModal
        request={initialRequests[0]}
        user={adminUser}
        onClose={vi.fn()}
        onAssigned={vi.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Backend authorization error"
      );
    });
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Confirm Assignment" })
    ).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => {
      expect(
        screen.getByRole("option", { name: /Priya \(priya@gmail\.com\)/ })
      ).toBeInTheDocument();
    });
  });

  it("allows Admin to manage and assign testers to an existing project in Configuration", async () => {
    globalThis.fetch = vi.fn((url, opts = {}) => {
      const target = String(url);
      if (target.endsWith("/users/")) {
        return Promise.resolve({
          ok: true,
          json: async () => [
            { user_id: 2, name: "Ram", email: "ram@gmail.com", role: "user" },
            { user_id: 3, name: "Priya", email: "priya@gmail.com", role: "tester" },
            { user_id: 6, name: "Arun", email: "arun@gmail.com", role: "tester" },
          ],
        });
      }
      if (target.endsWith("/users/projects")) {
        return Promise.resolve({
          ok: true,
          json: async () => [
            {
              project_id: 2,
              project_name: "Asset Management System",
              project_lead: 2,
              project_lead_name: "Ram",
              member_ids: [],
            },
          ],
        });
      }
      if (target.endsWith("/users/projects/2/members") && opts.method === "PUT") {
        const body = JSON.parse(opts.body);
        expect(body.member_ids).toEqual([3, 6]);
        return Promise.resolve({
          ok: true,
          json: async () => ({
            project_id: 2,
            project_name: "Asset Management System",
            project_lead: 2,
            project_lead_name: "Ram",
            member_ids: [3, 6],
          }),
        });
      }
      return Promise.resolve({ ok: true, json: async () => [] });
    });

    render(<Configuration user={adminUser} />);

    const manageBtn = await screen.findByRole("button", {
      name: "Manage members for Asset Management System",
    });
    fireEvent.click(manageBtn);

    fireEvent.click(screen.getByLabelText(/Priya \(priya@gmail\.com\)/));
    fireEvent.click(screen.getByLabelText(/Arun \(arun@gmail\.com\)/));
    fireEvent.click(screen.getByRole("button", { name: "Save Members" }));

    await waitFor(() => {
      expect(
        screen.getByText("Priya (tester)", { selector: "span.tester-badge" })
      ).toBeInTheDocument();
      expect(
        screen.getByText("Arun (tester)", { selector: "span.tester-badge" })
      ).toBeInTheDocument();
    });
  });
});
