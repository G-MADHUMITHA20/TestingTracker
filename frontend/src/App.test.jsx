import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import App from "./App";

const mockGanttCtor = vi.fn();
vi.mock("frappe-gantt", () => ({
  default: function MockGantt(...args) {
    mockGanttCtor(...args);
  },
}));

const mockToFile = vi.fn().mockResolvedValue(undefined);
vi.mock("write-excel-file/browser", () => ({
  default: vi.fn(() => ({
    toFile: mockToFile,
  })),
}));

const sampleRequests = [
  {
    request_id: 1,
    project_name: "Tracker Core",
    project_lead: "Ram",
    email: "ram@gmail.com",
    testing_type: "Functional",
    priority: "High",
    status: "In Progress",
    deadline: "2026-12-20",
    created_at: "2026-12-01T10:00:00Z",
    created_by: 3,
  },
];

const sampleUsers = [
  {
    user_id: 1,
    name: "John",
    email: "john@gmail.com",
    role: "admin",
  },
];

const sampleProjects = [
  {
    project_id: 1,
    project_name: "Tracker Core",
    project_lead: "Ram",
  },
];

describe("Testing Tracker App", () => {
  beforeEach(() => {
    sessionStorage.clear();
    window.history.pushState({}, "", "/");
    vi.clearAllMocks();

    globalThis.fetch = vi.fn((url) => {
      const target = String(url);
      if (target.endsWith("/requests")) {
        return Promise.resolve({
          ok: true,
          json: async () => sampleRequests,
        });
      }
      if (target.endsWith("/users/login")) {
        return Promise.resolve({
          ok: true,
          json: async () => sampleUsers[0],
        });
      }
      if (target.endsWith("/users/")) {
        return Promise.resolve({
          ok: true,
          json: async () => sampleUsers,
        });
      }
      if (target.endsWith("/users/projects")) {
        return Promise.resolve({
          ok: true,
          json: async () => sampleProjects,
        });
      }
      return Promise.resolve({
        ok: true,
        json: async () => [],
      });
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders Login page when unauthenticated and fetches requests", async () => {
    render(<App />);

    expect(screen.getByText("Testing Requirement Tracker")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Enter Email")).toBeInTheDocument();

    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledWith(
        `${import.meta.env.VITE_API_URL}/requests`,
        expect.objectContaining({ cache: "no-store" })
      );
    });
  });

  it("logs in as admin and navigates Dashboard, Statistics, Calendar, Timeline, and Configuration", async () => {
    render(<App />);

    fireEvent.change(screen.getByPlaceholderText("Enter Email"), {
      target: { value: "john@gmail.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("Enter Password"), {
      target: { value: "12345" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Login" }));

    await waitFor(() => {
      expect(screen.getByText("Testing Dashboard")).toBeInTheDocument();
    });

    expect(
      screen.getByRole("cell", { name: "Tracker Core" })
    ).toBeInTheDocument();

    // Switch to Statistics tab and trigger Excel export
    fireEvent.click(screen.getByText("Statistics"));
    expect(screen.getByRole("button", { name: "Export" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Export" }));
    await waitFor(() => {
      expect(mockToFile).toHaveBeenCalledWith("Testing_Requests.xlsx");
    });

    // Navigate to Calendar
    fireEvent.click(screen.getByText("Calendar"));
    expect(screen.getByRole("button", { name: "Today" })).toBeInTheDocument();

    // Navigate to Timeline (GanttChart)
    fireEvent.click(screen.getByText("Timeline"));
    expect(screen.getByText("Testing Timeline")).toBeInTheDocument();
    expect(mockGanttCtor).toHaveBeenCalled();

    // Navigate to Configuration
    fireEvent.click(screen.getByText("Configuration"));
    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledWith(
        `${import.meta.env.VITE_API_URL}/users/`
      );
      expect(globalThis.fetch).toHaveBeenCalledWith(
        `${import.meta.env.VITE_API_URL}/users/projects`
      );
    });
  });

  it("renders TesterPortal and UserPortal for their respective roles", async () => {
    sessionStorage.setItem(
      "user",
      JSON.stringify({
        user_id: 2,
        name: "Priya",
        email: "priya@gmail.com",
        role: "tester",
      })
    );

    const { unmount } = render(<App />);
    await waitFor(() => {
      expect(screen.getByText("Testing Dashboard")).toBeInTheDocument();
    });
    unmount();

    sessionStorage.setItem(
      "user",
      JSON.stringify({
        user_id: 3,
        name: "Ram",
        email: "ram@gmail.com",
        role: "user",
      })
    );
    window.history.pushState({}, "", "/user/myrequest");

    render(<App />);
    await waitFor(() => {
      expect(screen.getByText("Your Requests")).toBeInTheDocument();
    });
  });
});
