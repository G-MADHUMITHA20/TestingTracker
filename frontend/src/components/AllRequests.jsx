import { useState, useRef, useEffect } from "react";
import { Filter, Pen, Eye, Trash2, UserCheck } from "lucide-react";
import RequestModal from "./RequestModal";
import EditRequestModal from "./EditRequestModal";
import AssignTesterModal from "./AssignTesterModal";
import { toast } from "sonner";

function AllRequests({
  requests,
  setRequests,
  user,
  refreshRequests,
  readOnlyActions = false,
}) {
  const activeUser =
    user || JSON.parse(sessionStorage.getItem("user") || "null");

  const [openFilter, setOpenFilter] = useState(null);
  const [popupPosition, setPopupPosition] = useState({ top: 0, left: 0 });
  const popupRef = useRef(null);

  const [projectFilter, setProjectFilter] = useState("All");
  const [testerFilter, setTesterFilter] = useState("All");
  const [deadlineFilter, setDeadlineFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState(["All"]);
  const [priorityFilter, setPriorityFilter] = useState(["All"]);
  const [typeFilter, setTypeFilter] = useState(["All"]);

  const [selectedRequest, setSelectedRequest] = useState(null);
  const [editingRequest, setEditingRequest] = useState(null);
  const [assigningRequest, setAssigningRequest] = useState(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (
        popupRef.current &&
        !popupRef.current.contains(event.target) &&
        !event.target.closest(".filter-icon")
      ) {
        setOpenFilter(null);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const openPopup = (filterName, e) => {
    const rect = e.currentTarget.getBoundingClientRect();

    setPopupPosition({
      top: rect.bottom + window.scrollY + 20,
      left: rect.left + window.scrollX - 100,
    });

    setOpenFilter((prev) => (prev === filterName ? null : filterName));
  };

  const uniqueProjects = [
    ...new Set(requests.map((r) => r.project_name).filter(Boolean)),
  ].sort();

  const uniqueTesters = [
    ...new Set(requests.map((r) => r.assigned_tester_name).filter(Boolean)),
  ].sort();

  const filteredRequests = requests.filter((req) => {
    const projectMatch =
      projectFilter === "All" || req.project_name === projectFilter;

    const testerMatch =
      testerFilter === "All" ||
      (testerFilter === "Unassigned"
        ? !req.assigned_tester_id
        : req.assigned_tester_name === testerFilter);

    const deadlineMatch = !deadlineFilter || req.deadline === deadlineFilter;

    const statusMatch =
      statusFilter.includes("All") || statusFilter.includes(req.status);

    const priorityMatch =
      priorityFilter.includes("All") || priorityFilter.includes(req.priority);

    const typeMatch =
      typeFilter.includes("All") || typeFilter.includes(req.testing_type);

    return (
      projectMatch &&
      testerMatch &&
      deadlineMatch &&
      statusMatch &&
      priorityMatch &&
      typeMatch
    );
  });

  const toggleStatus = (value) => {
    setStatusFilter((prev) => {
      if (value === "All") {
        return ["All"];
      }
      let updated = prev.filter((v) => v !== "All");
      if (updated.includes(value)) {
        updated = updated.filter((v) => v !== value);
      } else {
        updated.push(value);
      }
      if (updated.length === 0) {
        return ["All"];
      }
      return updated;
    });
  };

  const togglePriority = (value) => {
    setPriorityFilter((prev) => {
      if (value === "All") {
        return ["All"];
      }
      let updated = prev.filter((v) => v !== "All");
      if (updated.includes(value)) {
        updated = updated.filter((v) => v !== value);
      } else {
        updated.push(value);
      }
      if (updated.length === 0) {
        return ["All"];
      }
      return updated;
    });
  };

  const toggleType = (value) => {
    setTypeFilter((prev) => {
      if (value === "All") {
        return ["All"];
      }
      let updated = prev.filter((v) => v !== "All");
      if (updated.includes(value)) {
        updated = updated.filter((v) => v !== value);
      } else {
        updated.push(value);
      }
      if (updated.length === 0) {
        return ["All"];
      }
      return updated;
    });
  };

  const handleSave = async (updatedRequest) => {
    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/requests/${updatedRequest.request_id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            "X-User-Id": String(activeUser?.user_id || ""),
          },
          body: JSON.stringify({
            testing_type: updatedRequest.testing_type,
            priority: updatedRequest.priority,
            status: updatedRequest.status,
            testing_results: updatedRequest.testing_results ?? null,
          }),
        }
      );

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.detail || "Error updating request");
      }

      const savedRequest = await response.json();

      setRequests((prev) =>
        prev.map((req) =>
          req.request_id === savedRequest.request_id ? savedRequest : req
        )
      );

      if (typeof refreshRequests === "function") {
        refreshRequests();
      }

      setEditingRequest(null);
      toast.success("Request updated successfully");
    } catch (error) {
      toast.error(error.message || "Error updating request");
    }
  };

  const handleAssigned = (updatedRequest) => {
    setRequests((prev) =>
      prev.map((req) =>
        req.request_id === updatedRequest.request_id ? updatedRequest : req
      )
    );
    if (typeof refreshRequests === "function") {
      refreshRequests();
    }
  };

  const deleteRequest = async (request) => {
    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/requests/${request.request_id}`,
        {
          method: "DELETE",
          headers: {
            "X-User-Id": String(activeUser?.user_id || ""),
          },
        }
      );

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.detail || "Deletion failed");
      }

      const data = await response.json();

      setRequests((prev) =>
        prev.filter((req) => req.request_id !== request.request_id)
      );

      toast.success(data.message);
    } catch (error) {
      toast.error(error.message || "Deletion failed");
    }
  };

  const activeRole = (activeUser?.role || "").trim().toLowerCase();

  const canAssignRequest = (req) =>
    !readOnlyActions &&
    activeRole === "admin" &&
    req.status !== "Completed";

  const canEditRequest = (req) => {
    if (readOnlyActions) return false;
    if (activeRole === "admin") return true;
    if (activeRole === "tester") {
      return req.assigned_tester_id === activeUser.user_id;
    }
    if (activeRole === "user") {
      return (
        req.created_by === activeUser.user_id && req.status === "Pending"
      );
    }
    return false;
  };

  const canDeleteRequest = (req) => {
    if (readOnlyActions) return false;
    if (activeRole === "admin") return true;
    if (activeRole === "user") {
      return (
        req.created_by === activeUser.user_id && req.status === "Pending"
      );
    }
    return false;
  };

  return (
    <>
      <div className="requests-filter-bar">
        <div className="filter-control">
          <label htmlFor="filter-project">Project</label>
          <select
            id="filter-project"
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
          >
            <option value="All">All Projects</option>
            {uniqueProjects.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-control">
          <label htmlFor="filter-tester">Assigned Tester</label>
          <select
            id="filter-tester"
            value={testerFilter}
            onChange={(e) => setTesterFilter(e.target.value)}
          >
            <option value="All">All Testers</option>
            <option value="Unassigned">Unassigned</option>
            {uniqueTesters.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-control">
          <label htmlFor="filter-deadline">Deadline</label>
          <input
            id="filter-deadline"
            type="date"
            value={deadlineFilter}
            onChange={(e) => setDeadlineFilter(e.target.value)}
          />
        </div>

        {(projectFilter !== "All" ||
          testerFilter !== "All" ||
          deadlineFilter !== "" ||
          !statusFilter.includes("All") ||
          !priorityFilter.includes("All") ||
          !typeFilter.includes("All")) && (
          <button
            type="button"
            className="clear-filters-btn"
            onClick={() => {
              setProjectFilter("All");
              setTesterFilter("All");
              setDeadlineFilter("");
              setStatusFilter(["All"]);
              setPriorityFilter(["All"]);
              setTypeFilter(["All"]);
            }}
          >
            Reset Filters
          </button>
        )}
      </div>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Project</th>
              <th>Lead</th>
              <th>Assigned Tester</th>

              <th>
                <div className="th-with-filter">
                  Type
                  <Filter
                    size={16}
                    className="filter-icon"
                    onClick={(e) => openPopup("type", e)}
                  />
                </div>
              </th>

              <th>
                <div className="th-with-filter">
                  Priority
                  <Filter
                    size={16}
                    className="filter-icon"
                    onClick={(e) => openPopup("priority", e)}
                  />
                </div>
              </th>

              <th>
                <div className="th-with-filter">
                  Status
                  <Filter
                    size={16}
                    className="filter-icon"
                    onClick={(e) => openPopup("status", e)}
                  />
                </div>
              </th>

              <th>Deadline</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredRequests.length === 0 ? (
              <tr>
                <td
                  colSpan={8}
                  style={{
                    textAlign: "center",
                    fontSize: "20px",
                    padding: "20px",
                  }}
                >
                  No Requests Found
                </td>
              </tr>
            ) : (
              filteredRequests.map((req) => (
                <tr key={req.request_id}>
                  <td>{req.project_name}</td>
                  <td>{req.project_lead}</td>
                  <td>
                    {req.assigned_tester_name ? (
                      <span className="tester-badge">
                        {req.assigned_tester_name}
                      </span>
                    ) : (
                      <span className="unassigned-badge">Unassigned</span>
                    )}
                  </td>
                  <td>{req.testing_type}</td>

                  <td
                    className={`priority ${req.priority
                      .toLowerCase()
                      .trim()}`}
                  >
                    {req.priority}
                  </td>

                  <td>
                    <p
                      className={`status ${req.status
                        .toLowerCase()
                        .replace(/\s+/g, "")}`}
                    >
                      {req.status}
                    </p>
                  </td>

                  <td>
                    {new Date(req.deadline).toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </td>

                  <td>
                    <div className="action-buttons">
                      <button
                        type="button"
                        className="view-btn"
                        title="View Request Details"
                        aria-label={`View Request #${req.request_id}`}
                        onClick={() => setSelectedRequest(req)}
                      >
                        <Eye size={20} />
                      </button>

                      {canAssignRequest(req) && (
                        <button
                          type="button"
                          className="assign-btn"
                          title={
                            req.assigned_tester_id
                              ? "Reassign Tester"
                              : "Assign Tester"
                          }
                          aria-label={
                            req.assigned_tester_id
                              ? `Reassign Tester for #${req.request_id}`
                              : `Assign Tester for #${req.request_id}`
                          }
                          onClick={(e) => {
                            e.stopPropagation();
                            setAssigningRequest(req);
                          }}
                        >
                          <UserCheck size={16} />
                          <span>
                            {req.assigned_tester_id ? "Reassign" : "Assign Tester"}
                          </span>
                        </button>
                      )}

                      {canEditRequest(req) && (
                        <button
                          type="button"
                          className="edit-btn"
                          title={
                            activeUser?.role === "tester"
                              ? "Update Testing Progress"
                              : "Edit Request"
                          }
                          aria-label={`Update Request #${req.request_id}`}
                          onClick={() => setEditingRequest(req)}
                        >
                          <Pen size={20} />
                        </button>
                      )}

                      {canDeleteRequest(req) && (
                        <button
                          type="button"
                          className="delete-btn"
                          title="Delete Request"
                          aria-label={`Delete Request #${req.request_id}`}
                          onClick={() => deleteRequest(req)}
                        >
                          <Trash2 size={20} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Floating Popup */}
      {openFilter && (
        <div
          className="floating-popup"
          ref={popupRef}
          style={{
            top: popupPosition.top,
            left: popupPosition.left,
          }}
        >
          {openFilter === "status" &&
            [
              "All",
              "Pending",
              "Assigned",
              "In Progress",
              "Completed",
              "Blocked",
            ].map((status) => (
              <label key={status} className="popup-option">
                <div>{status}</div>

                <div>
                  <input
                    type="checkbox"
                    checked={statusFilter.includes(status)}
                    onChange={() => toggleStatus(status)}
                    style={{ width: "18px", height: "18px" }}
                  />
                </div>
              </label>
            ))}

          {openFilter === "priority" &&
            ["All", "Low", "Medium", "High"].map((priority) => (
              <label key={priority} className="popup-option">
                <div>{priority}</div>
                <div>
                  <input
                    type="checkbox"
                    checked={priorityFilter.includes(priority)}
                    onChange={() => togglePriority(priority)}
                  />
                </div>
              </label>
            ))}

          {openFilter === "type" &&
            [
              "All",
              "Functional Testing",
              "Security Testing",
              "UAT",
              "Performance Testing",
              "Regression Testing",
            ].map((type) => (
              <label key={type} className="popup-option">
                <div>{type}</div>
                <div>
                  <input
                    type="checkbox"
                    checked={typeFilter.includes(type)}
                    onChange={() => toggleType(type)}
                  />
                </div>
              </label>
            ))}
        </div>
      )}

      <RequestModal
        request={selectedRequest}
        user={activeUser}
        onClose={() => setSelectedRequest(null)}
        onAssignClick={(req) => setAssigningRequest(req)}
      />

      {editingRequest && (
        <EditRequestModal
          key={editingRequest.request_id}
          request={editingRequest}
          user={activeUser}
          onClose={() => setEditingRequest(null)}
          onSave={handleSave}
        />
      )}

      {assigningRequest && (
        <AssignTesterModal
          key={`assign-${assigningRequest.request_id}`}
          request={assigningRequest}
          user={activeUser}
          onClose={() => setAssigningRequest(null)}
          onAssigned={handleAssigned}
        />
      )}
    </>
  );
}

export default AllRequests;
