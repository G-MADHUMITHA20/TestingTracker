import "./App.css";
import { useState, useEffect, useCallback, useRef } from "react";
import { Toaster, toast } from "sonner";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Login from "./components/Login";
import AdminPortal from "./components/pages/AdminPortal";
import TesterPortal from "./components/pages/TesterPortal";
import UserPortal from "./components/pages/UserPortal";

const SYNC_INTERVAL_MS = 5000;

function App() {
  const [requests, setRequests] = useState([]);
  const [user, setUser] = useState(
    JSON.parse(sessionStorage.getItem("user")) || null
  );
  const latestFetchSeqRef = useRef(0);
  const hasLoadedOnceRef = useRef(false);
  const prevAssignedIdsRef = useRef(new Set());

  const applyRequestsList = useCallback(
    (list) => {
      if (user?.role === "tester") {
        const currentAssignedIds = new Set(
          list
            .filter((req) => req.assigned_tester_id === user.user_id)
            .map((req) => req.request_id)
        );
        if (hasLoadedOnceRef.current) {
          const newlyAssigned = list.filter(
            (req) =>
              req.assigned_tester_id === user.user_id &&
              !prevAssignedIdsRef.current.has(req.request_id)
          );
          newlyAssigned.forEach((req) => {
            toast.info(
              `New testing request assigned: #${req.request_id} (${req.project_name})`
            );
          });
        }
        prevAssignedIdsRef.current = currentAssignedIds;
      } else {
        prevAssignedIdsRef.current = new Set();
      }

      hasLoadedOnceRef.current = true;
      setRequests(list);
    },
    [user]
  );

  const refreshRequests = useCallback(
    async ({ showError = false } = {}) => {
      const seq = ++latestFetchSeqRef.current;
      try {
        const response = await fetch(
          `${import.meta.env.VITE_API_URL}/requests`,
          {
            cache: "no-store",
          }
        );
        if (!response.ok) {
          throw new Error("Error Fetching Requests");
        }
        const data = await response.json();
        if (seq !== latestFetchSeqRef.current) {
          return;
        }
        applyRequestsList(Array.isArray(data) ? data : []);
      } catch (error) {
        if (showError) {
          console.log(error);
          toast.error("Error Fetching Requests");
        }
      }
    },
    [applyRequestsList]
  );

  useEffect(() => {
    hasLoadedOnceRef.current = false;
    prevAssignedIdsRef.current = new Set();
    const seq = ++latestFetchSeqRef.current;
    const controller = new AbortController();

    fetch(`${import.meta.env.VITE_API_URL}/requests`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error("Error Fetching Requests");
        }
        return response.json();
      })
      .then((data) => {
        if (seq !== latestFetchSeqRef.current) return;
        applyRequestsList(Array.isArray(data) ? data : []);
      })
      .catch((error) => {
        if (error.name === "AbortError") return;
        console.log(error);
        toast.error("Error Fetching Requests");
      });

    return () => controller.abort();
  }, [applyRequestsList]);

  useEffect(() => {
    if (!user?.user_id) return undefined;

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        refreshRequests();
      }
    };

    const intervalId = setInterval(() => {
      if (document.visibilityState === "visible") {
        refreshRequests();
      }
    }, SYNC_INTERVAL_MS);

    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
    };
  }, [user?.user_id, refreshRequests]);

  const handleLogin = (userData) => {
    sessionStorage.setItem("user", JSON.stringify(userData));
    setUser(userData);
  };

  const handleLogout = () => {
    sessionStorage.removeItem("user");
    setUser(null);
  };

  return (
    <BrowserRouter>
      <Toaster position="top-right" richColors />

      <Routes>
        {!user ? (
          <>
            <Route path="/login" element={<Login onLogin={handleLogin} />} />
            <Route path="*" element={<Navigate to="/login" />} />
          </>
        ) : (
          <>
            <Route
              path="/admin/*"
              element={
                <AdminPortal
                  user={user}
                  setUser={setUser}
                  requests={requests}
                  setRequests={setRequests}
                  refreshRequests={refreshRequests}
                  onLogout={handleLogout}
                />
              }
            />

            <Route
              path="/tester/*"
              element={
                <TesterPortal
                  user={user}
                  requests={requests}
                  setRequests={setRequests}
                  refreshRequests={refreshRequests}
                  onLogout={handleLogout}
                />
              }
            />

            <Route
              path="/user/*"
              element={
                <UserPortal
                  user={user}
                  requests={requests}
                  setRequests={setRequests}
                  refreshRequests={refreshRequests}
                  onLogout={handleLogout}
                />
              }
            />

            <Route
              path="*"
              element={<Navigate to={`/${user.role}/dashboard`} />}
            />
          </>
        )}
      </Routes>
    </BrowserRouter>
  );
}

export default App;
