function RequestModal({ request, user, onClose, onAssignClick }) {
  if (!request) return null;

  const canAssign =
    (user?.role || "").trim().toLowerCase() === "admin" &&
    typeof onAssignClick === "function" &&
    request.status !== "Completed";

  const statusClass = (request.status || "").toLowerCase().replace(/\s+/g, "");
  const priorityClass = (request.priority || "").toLowerCase().trim();

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <span>
            Request #{request.request_id} — {request.project_name}
          </span>
        </div>

        <div className="modal-content request-detail-content">
          <div className="request-detail-group">
            <p>
              <strong>Request ID:</strong> #{request.request_id}
            </p>
            <p>
              <strong>Project:</strong> {request.project_name}
            </p>
            <p>
              <strong>Project Lead:</strong> {request.project_lead}
            </p>
            <p>
              <strong>Requested By:</strong>{" "}
              {request.created_by_name || request.email}
            </p>
            <p>
              <strong>Email:</strong> {request.email}
            </p>
            <p>
              <strong>Assigned Tester:</strong>{" "}
              {request.assigned_tester_name || "Unassigned"}
            </p>
          </div>

          <div className="request-detail-group">
            <p>
              <strong>Testing Type:</strong> {request.testing_type}
            </p>
            <p>
              <strong>Priority:</strong>{" "}
              <span className={`priority ${priorityClass}`}>
                {request.priority}
              </span>
            </p>
            <p>
              <strong>Current Status:</strong>{" "}
              <span className={`status ${statusClass}`}>{request.status}</span>
            </p>
            <p>
              <strong>Deadline:</strong> {request.deadline}
            </p>
          </div>

          <div className="request-detail-group">
            <p>
              <strong>Testing Requirement:</strong> {request.description}
            </p>
            {request.testing_results && (
              <p>
                <strong>Testing Results / Evidence:</strong>{" "}
                {request.testing_results}
              </p>
            )}
          </div>
        </div>

        <div className="request-modal-footer-actions">
          {canAssign && (
            <button
              type="button"
              className="assign-action-btn"
              onClick={() => {
                onClose();
                onAssignClick(request);
              }}
            >
              {request.assigned_tester_id ? "Reassign Tester" : "Assign Tester"}
            </button>
          )}
          <button type="button" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default RequestModal;
