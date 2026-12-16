import {
  LayoutDashboard,
  FilePlus,
  ClipboardList,
  Calendar,
  GitBranch,
  Settings
} from "lucide-react";

import { useNavigate, useLocation } from "react-router-dom";

function Sidebar({ user, pages }) {
  const navigate = useNavigate();
  const location = useLocation();

  const sidebarPages = pages || [
    {
      id: "dashboard",
      label: "Dashboard",
      icon: LayoutDashboard,
    },
    {
      id: "request",
      label: "Request Form",
      icon: FilePlus,
    },
    {
      id: "myrequest",
      label: "My Requests",
      icon: ClipboardList,
    },
    {
      id: "calendar",
      label: "Calendar",
      icon: Calendar,
    },
    {
      id: "timeline",
      label: "Timeline",
      icon: GitBranch,
    },
    {
      id: "configuration",
      label: "Configuration",
      icon: Settings,
    },
  ];

  const currentPage = location.pathname.split("/")[2];

  return (
    <div className="sidebar">
      <div className="sidebar-title">
        {user.role} Portal
      </div>

      <div className="user-profile">
        <div className="user-icon">
          {user.name[0]}
        </div>

        <div className="user-name">
          {user.name}
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "center",
            margin: "5px 55px",
          }}
          className={`role-badge ${user.role}`}
        >
          {user.role}
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "center",
            fontWeight: "500",
            marginTop: "10px",
          }}
        >
          {user.email}
        </div>
      </div>

      {sidebarPages.map((page) => {
        const Icon = page.icon;

        return (
          <div
            key={page.id}
            className={
              currentPage === page.id
                ? "sidebar-item-active"
                : "sidebar-item"
            }
            onClick={() => navigate(`/${user.role}/${page.id}`)}
          >
            <Icon size={20} strokeWidth={2} />
            <span>{page.label}</span>
          </div>
        );
      })}
    </div>
  );
}

export default Sidebar;