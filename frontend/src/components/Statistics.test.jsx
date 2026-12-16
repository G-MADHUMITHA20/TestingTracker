import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import Statistics from "./Statistics";
import writeExcelFile from "write-excel-file/browser";

const mockToFile = vi.fn().mockResolvedValue(undefined);

vi.mock("write-excel-file/browser", () => ({
  default: vi.fn(() => ({
    toFile: mockToFile,
  })),
}));

describe("Statistics", () => {
  const sampleRequests = [
    {
      request_id: 101,
      project_name: "Alpha",
      project_lead: "Jane",
      email: "jane@example.com",
      testing_type: "Regression",
      priority: "High",
      status: "Completed",
      deadline: "2026-12-20",
    },
    {
      request_id: 102,
      project_name: "Beta",
      project_lead: "John",
      email: "john@example.com",
      testing_type: "Regression",
      priority: "Medium",
      status: "In Progress",
      deadline: "2026-12-25",
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders completion rates and exports Testing_Requests.xlsx", async () => {
    render(<Statistics requests={sampleRequests} />);

    expect(screen.getByText("Statistics")).toBeInTheDocument();
    expect(screen.getByText("Regression")).toBeInTheDocument();
    expect(screen.getByText("50%")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Export" }));

    await waitFor(() => {
      expect(writeExcelFile).toHaveBeenCalledTimes(1);
    });

    expect(writeExcelFile).toHaveBeenCalledWith(
      [
        [
          "Request_ID",
          "Project_Name",
          "Project_Lead",
          "Email",
          "Testing_Type",
          "Priority",
          "Status",
          "Deadline",
        ],
        [101, "Alpha", "Jane", "jane@example.com", "Regression", "High", "Completed", "2026-12-20"],
        [102, "Beta", "John", "john@example.com", "Regression", "Medium", "In Progress", "2026-12-25"],
      ],
      { sheet: "Testing Requests" }
    );
    expect(mockToFile).toHaveBeenCalledWith("Testing_Requests.xlsx");
  });
});
