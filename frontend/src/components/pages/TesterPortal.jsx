import { useState, useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { LayoutDashboard } from "lucide-react";

import Navbar from "../Navbar";
import Sidebar from "../Sidebar";
import StatsCards from "../StatsCards";
import AllRequests from "../AllRequests";
import Statistics from "../Statistics";

function TesterPortal({ user, requests, setRequests, refreshRequests, onLogout }) {
  const [activeTab, setActiveTab] = useState("assigned_requests");
  const [assignedProjects, setAssignedProjects] = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(true);

  useEffect(() => {
    if (!user?.user_id) return;
    const controller = new AbortController();

    fetch(`${import.meta.env.VITE_API_URL}/users/${user.user_id}/projects`, {
      signal: controller.signal,
      headers: {
        "X-User-Id": String(user.user_id),
      },
    })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        setAssignedProjects(Array.isArray(data) ? data : []);
      })
      .catch((error) => {
        if (error.name !== "AbortError") {
          console.error(error);
          setAssignedProjects([]);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoadingProjects(false);
        }
      });

    return () => controller.abort();
  }, [user?.user_id]);

  const myAssignedRequests = requests.filter(
    (req) => req.assigned_tester_id === user.user_id
  );

  const myProjectIds = new Set(assignedProjects.map((p) => p.project_id));
  const myProjectNames = new Set(assignedProjects.map((p) => p.project_name));

  const projectRequests = requests.filter(
    (req) =>
      (req.project_id != null && myProjectIds.has(req.project_id)) ||
      (req.project_id == null && myProjectNames.has(req.project_name))
  );

  return (
    <div className="portal-layout">
      <Sidebar
        user={user}
        pages={[
          {
            id: "dashboard",
            label: "Dashboard",
            icon: LayoutDashboard,
          },
        ]}
      />

      <div className="main-content">
        <Navbar user={user} onLogout={onLogout} />

        <div className="content">
          <div className="content-inner">
            <Routes>
              <Route path="/" element={<Navigate to="dashboard" />} />

              <Route
                path="dashboard"
                element={
                  <>
                    <StatsCards requests={myAssignedRequests} />

                    <div className="panel">
                      <div className="panel-header">Testing Dashboard</div>
                      <div className="panel-body">
                        <div className="tabs">
                          <span
                            className={
                              activeTab === "assigned_requests" ? "active" : ""
                            }
                            onClick={() => setActiveTab("assigned_requests")}
                          >
                            My Assigned Requests ({myAssignedRequests.length})
                          </span>

                          <span
                            className={
                              activeTab === "project_requests" ? "active" : ""
                            }
                            onClick={() => setActiveTab("project_requests")}
                          >
                            Project Requests ({projectRequests.length})
                          </span>

                          <span
                            className={
                              activeTab === "my_projects" ? "active" : ""
                            }
                            onClick={() => setActiveTab("my_projects")}
                          >
                            My Projects ({assignedProjects.length})
                          </span>

                          <span
                            className={
                              activeTab === "statistics" ? "active" : ""
                            }
                            onClick={() => setActiveTab("statistics")}
                          >
                            Statistics
                          </span>
                        </div>

                        {activeTab === "assigned_requests" && (
                          <AllRequests
                            requests={myAssignedRequests}
                            setRequests={setRequests}
                            user={user}
                            refreshRequests={refreshRequests}
                          />
                        )}

                        {activeTab === "project_requests" && (
                          <>
                            <p className="tester-visibility-note">
                              Showing requests across your assigned projects. You
                              can update execution status only on requests
                              specifically assigned to you.
                            </p>
                            <AllRequests
                              requests={projectRequests}
                              setRequests={setRequests}
                              user={user}
                              refreshRequests={refreshRequests}
                              readOnlyActions
                            />
                          </>
                        )}

                        {activeTab === "my_projects" && (
                          <div className="table-container">
                            <table>
                              <thead>
                                <tr>
                                  <th>Project ID</th>
                                  <th>Project Name</th>
                                  <th>Project Lead</th>
                                  <th>Project Requests</th>
                                  <th>Assigned to Me</th>
                                </tr>
                              </thead>
                              <tbody>
                                {loadingProjects ? (
                                  <tr>
                                    <td colSpan={5}>Loading projects...</td>
                                  </tr>
                                ) : assignedProjects.length === 0 ? (
                                  <tr>
                                    <td colSpan={5}>
                                      No projects assigned to your account.
                                    </td>
                                  </tr>
                                ) : (
                                  assignedProjects.map((proj) => {
                                    const totalForProj = projectRequests.filter(
                                      (r) =>
                                        r.project_id === proj.project_id ||
                                        r.project_name === proj.project_name
                                    ).length;
                                    const mineForProj =
                                      myAssignedRequests.filter(
                                        (r) =>
                                          r.project_id === proj.project_id ||
                                          r.project_name === proj.project_name
                                      ).length;
                                    return (
                                      <tr key={proj.project_id}>
                                        <td>#{proj.project_id}</td>
                                        <td>{proj.project_name}</td>
                                        <td>
                                          {proj.project_lead_name ||
                                            `Lead #${proj.project_lead}`}
                                        </td>
                                        <td>{totalForProj}</td>
                                        <td>{mineForProj}</td>
                                      </tr>
                                    );
                                  })
                                )}
                              </tbody>
                            </table>
                          </div>
                        )}

                        {activeTab === "statistics" && (
                          <Statistics requests={myAssignedRequests} />
                        )}
                      </div>
                    </div>
                  </>
                }
              />
            </Routes>
          </div>
        </div>
      </div>
    </div>
  );
}

export default TesterPortal;
