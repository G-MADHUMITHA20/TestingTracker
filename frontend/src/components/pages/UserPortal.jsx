import { useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import Navbar from "../Navbar";
import Sidebar from "../Sidebar";
import {
  Plus,
  LayoutDashboard,
  ClipboardCheck,
  ClipboardList,
} from "lucide-react";

import StatsCards from "../StatsCards";
import Dashboard from "../Dashboard";
import RequestForm from "../RequestForm";
import AllRequests from "../AllRequests";

function UserPortal({ user, requests, setRequests, refreshRequests, onLogout }) {
  const [newRequest, setNewRequest] = useState(false);

  const myRequests = requests.filter(
    (req) => req.created_by === user.user_id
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
          {
            id: "myrequest",
            label: "My Requests",
            icon: ClipboardList,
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
                    <StatsCards requests={requests} />
                    <Dashboard
                      requests={requests}
                      setRequests={setRequests}
                      user={user}
                      refreshRequests={refreshRequests}
                    />
                  </>
                }
              />

              <Route
                path="myrequest"
                element={
                  <div className="panel">
                    <div
                      className="panel-header"
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "10px",
                        }}
                      >
                        <div>Your Requests</div>
                        <ClipboardCheck size={25} />
                      </div>

                      <button
                        className="new-request-btn"
                        onClick={() => setNewRequest(true)}
                      >
                        <Plus size={20} />
                      </button>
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

export default UserPortal;