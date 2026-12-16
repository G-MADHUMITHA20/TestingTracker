import GanttChart from "./GanttChart";

function Timeline({requests}){
    const sortedRequests = [...requests].sort(
        (a,b) => new Date(a.deadline)- new Date(b.deadline)
    );
    const groupedRequests = sortedRequests.reduce((groups,req) => {
        const month= new Date(req.deadline).toLocaleDateString("en-GB", { month: "long", year: "numeric"});
        if(!groups[month]){
            groups[month] = [];
        }
        groups[month].push(req);
        return groups;
    },{})
    return(
      <div className="timeline-page">
        {Object.entries(groupedRequests).map(([date,reqs]) => (
            <div key={date} className="timeline-group">
                <div className="timeline-month">
                    {date}
                </div>
                <div className="timeline-cards">
                    {reqs.map((req) => (
                        <div key={req.request_id} className={`timeline-card timeline-${req.priority.toLowerCase()}`}>
                            <h3 >{req.project_name}  -  {new Date(req.deadline).toLocaleDateString("en-GB",{ day:"numeric", month: "short", year: "numeric"})}</h3>
                            <p style={{marginTop:"0px"}}>{req.testing_type}</p>
                            <p style={{display:"flex", alignItems:"center" ,gap:"10px",marginBottom:"0px"}}>
                                <span 
                                    style={{marginTop:"0px"}}
                                    className= {`status ${req.status
                                        .toLowerCase()
                                        .replace(" ","")}`}>
                                    {req.status}
                                </span>
                                <span   className={`${req.priority.toLowerCase()}`}>{req.priority}</span>
   
                            </p>
                            
                        </div>
                    ))}
                </div>
            </div>
        ))}
        <GanttChart requests={requests} />
      </div>  
    );
}
export default Timeline;