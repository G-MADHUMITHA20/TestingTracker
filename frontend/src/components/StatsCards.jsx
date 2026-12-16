function StatsCards({ requests, showAdminSummary = false }) {
  const total = requests.length;

  const pending = requests.filter(
    (r) => (r.status || "").toLowerCase() === "pending"
  ).length;

  const assigned = requests.filter(
    (r) => (r.status || "").toLowerCase() === "assigned"
  ).length;

  const inProgress = requests.filter(
    (r) => (r.status || "").toLowerCase() === "in progress"
  ).length;

  const completed = requests.filter(
    (r) => (r.status || "").toLowerCase() === "completed"
  ).length;

  const blocked = requests.filter(
    (r) => (r.status || "").toLowerCase() === "blocked"
  ).length;

  const unassigned = requests.filter((r) => !r.assigned_tester_id).length;

  const testerWorkload = showAdminSummary
    ? Object.values(
        requests.reduce((acc, req) => {
          if (!req.assigned_tester_id) return acc;
          const status = (req.status || "").toLowerCase();
          const isActive =
            status === "assigned" ||
            status === "in progress" ||
            status === "blocked";
          if (!acc[req.assigned_tester_id]) {
            acc[req.assigned_tester_id] = {
              testerId: req.assigned_tester_id,
              name: req.assigned_tester_name || `Tester #${req.assigned_tester_id}`,
              active: 0,
              completed: 0,
            };
          }
          if (isActive) {
            acc[req.assigned_tester_id].active += 1;
          } else if (status === "completed") {
            acc[req.assigned_tester_id].completed += 1;
          }
          return acc;
        }, {})
      ).sort((a, b) => b.active - a.active || a.name.localeCompare(b.name))
    : [];

  return (
    <>
      <div className="stats-container">
        <div className="stat-card">
          <h2>{total}</h2>
          <p>Total Requests</p>
        </div>
        {showAdminSummary && (
          <div className="stat-card">
            <h2>{pending}</h2>
            <p>Pending</p>
          </div>
        )}
        <div className="stat-card">
          <h2>{assigned}</h2>
          <p>Assigned</p>
        </div>
        <div className="stat-card">
          <h2>{inProgress}</h2>
          <p>In Progress</p>
        </div>
        <div className="stat-card">
          <h2>{completed}</h2>
          <p>Completed</p>
        </div>
        {showAdminSummary ? (
          <div className="stat-card">
            <h2>{unassigned}</h2>
            <p>Unassigned</p>
          </div>
        ) : (
          <div className="stat-card">
            <h2>{blocked}</h2>
            <p>Blocked</p>
          </div>
        )}
      </div>

      {showAdminSummary && testerWorkload.length > 0 && (
        <div className="workload-strip">
          <span className="workload-strip-title">Tester Active Workload:</span>
          <div className="workload-chips">
            {testerWorkload.map((item) => (
              <span key={item.testerId} className="workload-chip">
                <strong>{item.name}</strong>: {item.active} active
                {item.completed > 0 ? ` (${item.completed} done)` : ""}
              </span>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

export default StatsCards;
