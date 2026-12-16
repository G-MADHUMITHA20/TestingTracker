import { useState } from "react";

function EditRequestModal({ request, user, onClose, onSave }) {
  const isTester = user?.role === "tester";
  const isRequester = user?.role === "user";

  const [status, setStatus] = useState(request?.status || "");
  const [priority, setPriority] = useState(request?.priority || "");
  const [testingType, setTestingType] = useState(request?.testing_type || "");
  const [testingResults, setTestingResults] = useState(
    request?.testing_results || ""
  );

  if (!request) return null;

  const testerStatusOptions =
    request.status === "Assigned"
      ? ["Assigned", "In Progress", "Blocked", "Completed"]
      : ["In Progress", "Blocked", "Completed"];

  const adminStatusOptions = [
    "Pending",
    ...(request.assigned_tester_id ? ["Assigned"] : []),
    "In Progress",
    "Completed",
    "Blocked",
  ];

  const handleSaveClick = () => {
    onSave({
      ...request,
      testing_type: testingType,
      priority,
      status,
      testing_results: testingResults,
    });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-box edit-modal-box"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="panel-header">
          {isTester ? "Update Testing Progress" : "Edit Request"} — #
          {request.request_id} ({request.project_name})
        </div>

        <div className="modal-content edit-modal-content">
          {isTester && (
            <div className="tester-edit-summary">
              <div>
                <strong>Testing Requirement:</strong> {request.description}
              </div>
              <div>
                <strong>Current Status:</strong> {request.status}
              </div>
            </div>
          )}

          <label htmlFor="edit-testing-type">Testing Type</label>
          <select
            id="edit-testing-type"
            value={testingType}
            onChange={(e) => setTestingType(e.target.value)}
            disabled={isTester}
          >
            <option value="Functional Testing">Functional Testing</option>
            <option value="Security Testing">Security Testing</option>
            <option value="UAT">User Acceptance Testing</option>
            <option value="Performance Testing">Performance Testing</option>
            <option value="Regression Testing">Regression Testing</option>
          </select>

          <label htmlFor="edit-priority">Priority</label>
          <select
            id="edit-priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            disabled={isTester}
          >
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          <label htmlFor="edit-status">Status</label>
          <select
            id="edit-status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            disabled={isRequester}
          >
            {(isTester ? testerStatusOptions : adminStatusOptions).map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>

          {(isTester || user?.role === "admin") && (
            <>
              <label htmlFor="edit-testing-results">
                Testing Results / Evidence Notes
              </label>
              <textarea
                id="edit-testing-results"
                placeholder="Enter test execution findings, pass/fail summary, or evidence link..."
                value={testingResults}
                onChange={(e) => setTestingResults(e.target.value)}
              />
            </>
          )}

          <div className="edit-modal-actions">
            <button type="button" className="cancel-btn" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="save-status-btn"
              onClick={handleSaveClick}
            >
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default EditRequestModal;
