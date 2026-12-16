import { useState, useEffect, useRef } from "react";

function Navbar({ user, onLogout }) {
  const [logout, setLogout] = useState(false);
  const popupRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (
        popupRef.current &&
        !popupRef.current.contains(event.target) &&
        !event.target.closest(".user-icon")
      ) {
        setLogout(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

 
  return (
    <div className="navbar">
      <div className="navbar-left">
        <div className="navbar-brand">Testing Requirement Tracker</div>
        <p style={{ margin: "5px 0px", color: "#6f7b96" }}>
          Manage project testing requirements and track testing team progress
        </p>
      </div>

      <div className="navbar-right">
        <div className="user-info">
          <div
            style={{
              width: "45px",
              height: "45px",
              margin: "10px",
              alignItems: "center",
              fontSize: "24px",
              cursor: "pointer",
            }}
            className="user-icon"
            onClick={() => setLogout((prev) => !prev)}
          >
            {user.name[0]}
          </div>

          {logout && (
            <div
              ref={popupRef}
              className="user-logout"
              style={{ position: "fixed" }}
            >
              <div
                className="user-section"
                style={{
                  paddingBottom: "10px",
                  borderBottom: "1px solid #d1d1d179",
                }}
              >
                <div style={{ display: "flex" }}>
                  <div
                    style={{
                      width: "50px",
                      margin: "0px 10px",
                      height: "50px",
                      display:"flex",
                      alignItems:"center"
                    }}
                    className="user-icon"
                  >
                    {user.name[0]}
                  </div>
                </div>

                <div className="user-detail">
                  <div style={{ fontSize: "18px", fontWeight: "500" }}>
                    {user.name}
                  </div>

                  <div
                    style={{
                      fontWeight: "200",
                      fontSize: "14px",
                      marginTop: "1px",
                    }}
                  >
                    {user.email}
                  </div>

                  <div
                    style={{ margin: "10px 0px" }}
                    className={`role-badge ${user.role}`}
                  >
                    {user.role}
                  </div>
                </div>
              </div>

              <div
                className="logout-btn"
                style={{ marginTop: "5px", padding: "5px" }}
                onClick={onLogout}
              >
                Logout
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Navbar;