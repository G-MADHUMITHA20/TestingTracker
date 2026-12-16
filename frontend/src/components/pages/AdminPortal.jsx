import { useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import Navbar from "../Navbar";
import Sidebar from "../Sidebar";

import {
  Plus,
  LayoutDashboard,
  ClipboardList,
  CalendarCheck,
  GitBranch,
  Settings,
} from "lucide-react";

import StatsCards from "../StatsCards";
import Dashboard from "../Dashboard";
import RequestForm from "../RequestForm";
import Timeline from "../Timeline";
import Calendar from "../Calendar";
import AllRequests from "../AllRequests";
import Configuration from "../Configuration";

function AdminPortal({
  user,
  setUser,
  requests,
  setRequests,
  refreshRequests,
  onLogout,
}) {
  const [newRequest, setNewRequest] = useState(false);

  const myRequests = requests.filter(
    (req) => req.created_by === user.user_id
  );

  return (
    <div className="portal-layout">
      <Sidebar
        user={user}
        pages={[
          { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
          { id: "myrequest", label: "My Requests", icon: ClipboardList },
          { id: "calendar", label: "Calendar", icon: CalendarCheck },
          { id: "timeline", label: "Timeline", icon: GitBranch },
          { id: "configuration", label: "Configuration", icon: Settings },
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
                    <StatsCards requests={requests} showAdminSummary />
                    <Dashboard
                      requests={requests}
                      user={user}
                      setRequests={setRequests}
                      refreshRequests={refreshRequests}
                    />
                  </>
                }
              />

              <Route
                path="myrequest"
                element={
                  <div className="panel">
                    <div style={{display:"flex", alignItems:"center",justifyContent:"space-between"}} className="panel-header">
                      <div>Your Requests</div>
                      <div>
                        <button style={{height:"35px",width:"35px"}} className="new-request-btn" onClick={() => setNewRequest(true)}>
                          <Plus size={25} />
                        </button>
                      </div>
                    </div>
                    <div className="panel-body">
                      <AllRequests
                        requests={myRequests}
                        setRequests={setRequests}
                        user={user}
                        refreshRequests={refreshRequests}
                      />
                    </div>
                  </div>
                }
              />

              <Route
                path="timeline"
                element={<Timeline requests={requests} />}
              />

              <Route
                path="calendar"
                element={<Calendar requests={requests} />}
              />

              <Route
                path="configuration"
                element={<Configuration user={user} setUser={setUser} />}
              />
            </Routes>
          </div>
        </div>
      </div>

      {newRequest && (
        <div
          className="modal-overlay"
          onClick={() => setNewRequest(false)}
        >
          <div
            className="request-modal-wrapper"
            onClick={(e) => e.stopPropagation()}
          >
            <RequestForm
              user={user}
              requests={requests}
              setRequests={setRequests}
              onClose={() => setNewRequest(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminPortal;