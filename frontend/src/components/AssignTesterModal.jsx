import { useState, useEffect } from "react";
import { toast } from "sonner";

function AssignTesterModal({ request, user, onClose, onAssigned }) {
  const [eligibleTesters, setEligibleTesters] = useState([]);
  const [history, setHistory] = useState([]);
  const [selectedTesterId, setSelectedTesterId] = useState("");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const isReassign = Boolean(request?.assigned_tester_id);

  useEffect(() => {
    if (!request?.request_id || !user?.user_id) return;

    const controller = new AbortController();
    const headers = { "X-User-Id": String(user.user_id) };

    const loadModalData = async () => {
      setLoading(true);
      setLoadError("");
      setSelectedTesterId("");
      setEligibleTesters([]);
      setHistory([]);

      try {
        const [testersRes, historyRes] = await Promise.all([
          fetch(
            `${import.meta.env.VITE_API_URL}/requests/${request.request_id}/eligible-testers`,
            { signal: controller.signal, headers }
          ),
          fetch(
            `${import.meta.env.VITE_API_URL}/requests/${request.request_id}/history`,
            { signal: controller.signal, headers }
          ),
        ]);

        if (!testersRes.ok) {
          const err = await testersRes.json().catch(() => ({}));
          throw new Error(err.detail || "Failed to load eligible testers");
        }

        const testersData = await testersRes.json();
        if (!Array.isArray(testersData)) {
          throw new Error("Invalid eligible testers response from server");
        }

        const historyData = historyRes.ok ? await historyRes.json() : [];

        setEligibleTesters(testersData);
        setHistory(Array.isArray(historyData) ? historyData : []);
        setLoadError("");
      } catch (error) {
        if (error.name === "AbortError") return;
        console.error(error);
        setEligibleTesters([]);
        setLoadError(error.message || "Failed to load eligible testers");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadModalData();

    return () => controller.abort();
  }, [request?.request_id, request?.project_id, user?.user_id, retryCount]);

  if (!request) return null;

  const availableChoices = eligibleTesters.filter(
    (tester) => tester.user_id !== request.assigned_tester_id
  );

  const handleConfirm = async (e) => {
    e.preventDefault();

    if (loading) {
      toast.error("Please wait while eligible testers finish loading");
      return;
    }

    if (loadError) {
      toast.error("Unable to load eligible testers. Please click Retry.");
      return;
    }

    if (availableChoices.length === 0) {
      toast.error(
        isReassign
          ? "No other eligible testers are assigned to this project"
          : "No testers assigned to this project"
      );
      return;
    }

    if (!selectedTesterId) {
      toast.error("Please select a tester");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/requests/${request.request_id}/assign`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-User-Id": String(user.user_id),
          },
          body: JSON.stringify({
            tester_id: Number(selectedTesterId),
            reason: reason.trim() || null,
          }),
        }
      );

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.detail || "Assignment failed");
      }

      const updated = await response.json();
      onAssigned(updated);
      toast.success(
        isReassign
          ? `Request #${updated.request_id} reassigned to ${updated.assigned_tester_name}`
          : `Request #${updated.request_id} assigned to ${updated.assigned_tester_name}`
      );
      onClose();
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Failed to assign tester");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-box assign-modal-box"
        role="dialog"
        aria-modal="true"
        aria-label={isReassign ? "Reassign Tester" : "Assign Tester"}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="panel-header">
          {isReassign ? "Reassign Tester" : "Assign Tester"} — Request #
          {request.request_id}
        </div>

        <form className="assign-modal-form" onSubmit={handleConfirm} noValidate>
          <div className="assign-modal-body">
            <div className="assign-details-grid">
              <div>
                <strong>Request ID:</strong> #{request.request_id}
              </div>
              <div>
                <strong>Project Name:</strong> {request.project_name}
              </div>
              <div>
                <strong>Requested By:</strong>{" "}
                {request.created_by_name || request.email}
              </div>
              <div>
                <strong>Testing Type:</strong> {request.testing_type}
              </div>
              <div>
                <strong>Priority:</strong> {request.priority}
              </div>
              <div>
                <strong>Deadline:</strong> {request.deadline}
              </div>
              <div>
                <strong>Current Status:</strong> {request.status}
              </div>
              <div>
                <strong>Assigned Tester:</strong>{" "}
                {request.assigned_tester_name || "Unassigned"}
              </div>
              <div className="assign-detail-full">
                <strong>Testing Requirement:</strong> {request.description}
              </div>
            </div>

            <div className="assign-select-section">
              <label htmlFor="assign-tester-select">
                {isReassign ? "Select New Eligible Tester" : "Select Eligible Tester"}
              </label>
              <select
                id="assign-tester-select"
                value={selectedTesterId}
                onChange={(e) => setSelectedTesterId(e.target.value)}
                disabled={loading || !!loadError || availableChoices.length === 0}
              >
                {loading ? (
                  <option value="">Loading eligible testers...</option>
                ) : loadError ? (
                  <option value="">Unable to load eligible testers</option>
                ) : eligibleTesters.length === 0 ? (
                  <option value="">No testers assigned to this project</option>
                ) : availableChoices.length === 0 ? (
                  <option value="">
                    No other eligible testers available for reassignment.
                  </option>
                ) : (
                  <>
                    <option value="">Select a tester</option>
                    {availableChoices.map((tester) => (
                      <option key={tester.user_id} value={String(tester.user_id)}>
                        {tester.name} ({tester.email}) — {tester.active_workload} active
                      </option>
                    ))}
                  </>
                )}
              </select>

              {!loading && loadError && (
                <div className="assign-error-row" role="alert">
                  <span className="request-form-helper error">{loadError}</span>
                  <button
                    type="button"
                    className="retry-btn"
                    onClick={() => setRetryCount((c) => c + 1)}
                  >
                    Retry
                  </button>
                </div>
              )}

              {!loading && !loadError && eligibleTesters.length === 0 && (
                <p className="request-form-helper" role="status">
                  No testers assigned to this project. Go to{" "}
                  <strong>Configuration → Existing Projects → Manage Testers</strong>{" "}
                  to assign testers to <strong>{request.project_name}</strong>.
                </p>
              )}

              {!loading &&
                !loadError &&
                availableChoices.length > 0 &&
                !selectedTesterId && (
                  <p className="request-form-helper" role="status">
                    Please select an eligible tester to enable{" "}
                    {isReassign ? "Confirm Reassignment" : "Confirm Assignment"}.
                  </p>
                )}

              {isReassign && availableChoices.length > 0 && (
                <div style={{ marginTop: "10px" }}>
                  <label htmlFor="reassign-reason-input">
                    Reassignment Note (Optional)
                  </label>
                  <input
                    id="reassign-reason-input"
                    type="text"
                    placeholder="Reason for reassignment (e.g., workload balance)"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                  />
                </div>
              )}
            </div>

            {history.length > 0 && (
              <div className="assignment-history-box">
                <div className="assignment-history-title">Assignment History</div>
                <ul className="assignment-history-list">
                  {history.map((entry) => (
                    <li key={entry.history_id}>
                      {entry.previous_tester_name
                        ? `Reassigned from ${entry.previous_tester_name} to ${entry.new_tester_name}`
                        : `Assigned to ${entry.new_tester_name}`}
                      {entry.assigned_by_name ? ` by ${entry.assigned_by_name}` : ""}
                      {entry.reason ? ` — "${entry.reason}"` : ""}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="request-form-footer">
            <button
              type="button"
              className="cancel-btn"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="submit-btn request-submit-btn"
              disabled={
                submitting ||
                loading ||
                !!loadError ||
                !selectedTesterId
              }
            >
              {submitting
                ? "Saving..."
                : isReassign
                  ? "Confirm Reassignment"
                  : "Confirm Assignment"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AssignTesterModal;
