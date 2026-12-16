import { useState } from "react";
import AllRequests from "./AllRequests";
import Statistics from "./Statistics";

function Dashboard({ requests, user, setRequests, refreshRequests }) {
    const [activeTab, setActiveTab] = useState("all_requests");

    return (
        <div className="panel">
            <div className="panel-header">
                Testing Dashboard
            </div>
            <div className="panel-body">
                <div className="tabs">
                    <span
                        className={activeTab === "all_requests" ? "active" : ""}
                        onClick={() => setActiveTab("all_requests")}
                    >
                        All requests
                    </span>

                    <span
                        className={activeTab === "statistics" ? "active" : ""}
                        onClick={() => setActiveTab("statistics")}
                    >
                        Statistics
                    </span>
                </div>

                {activeTab === "all_requests" && (
                    <AllRequests
                        requests={requests}
                        setRequests={setRequests}
                        user={user}
                        refreshRequests={refreshRequests}
                    />
                )}

                {activeTab === "statistics" && (
                    <Statistics requests={requests} />
                )}
            </div>
        </div>
    );
}

export default Dashboard;
