import writeExcelFile from "write-excel-file/browser";


function Statistics({requests}){
    
    const testingTypes=[ ...new Set(
        requests.map(r => r.testing_type)
    )];

    const completionRates = testingTypes.map((type) => {

        const typeRequests = requests.filter( r=> r.testing_type === type);

        const completedCount = typeRequests.filter(
            r => r.status.toLowerCase() === "completed"
        ).length;

        const percentage = typeRequests.length === 0 ? 0 :
            Math.round((completedCount / typeRequests.length) * 100)
        
        return { type , percentage}; 
    
    });

    const downloadExcel = async () => {
        const headerRow = [
            "Request_ID",
            "Project_Name",
            "Project_Lead",
            "Email",
            "Testing_Type",
            "Priority",
            "Status",
            "Deadline",
        ];

        const rows = requests.map((req) => [
            req.request_id ?? "",
            req.project_name ?? "",
            req.project_lead ?? "",
            req.email ?? "",
            req.testing_type ?? "",
            req.priority ?? "",
            req.status ?? "",
            req.deadline ?? "",
        ]);

        await writeExcelFile([headerRow, ...rows], {
            sheet: "Testing Requests",
        }).toFile("Testing_Requests.xlsx");
    };
    return(
        <div>
            <div className="statistics-header">
                <h2>Statistics</h2>
                <button className="excel-button" onClick={downloadExcel}>Export</button>
            </div>
            
            <div className="widget-card">
                <h1>Completion Rate by Type</h1>

                <div>
                    {completionRates.map((item, index) => (
                        <div
                            key={index}
                            className="completion-item"
                        >
                            <div className="completion-header">
                                <span>{item.type}</span>
                                <span>{item.percentage}%</span>
                            </div> 
                            <div className="progress-track">
                                <div 
                                    className="progress-fill"

                                    style= {{
                                        width: `${item.percentage}%`,
                                        backgroundColor: item.percentage === 100 ? '#22c55e' : '#f59e0b'
                                }}    
                                />

                            </div>

                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

export default Statistics;