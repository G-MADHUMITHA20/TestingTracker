import { useEffect , useRef} from "react";
import Gantt from "frappe-gantt"; 
import "../../node_modules/frappe-gantt/dist/frappe-gantt.css";

function GanttChart({requests}){
    const ganttRef = useRef(null);

    useEffect(()=>{
        if (!requests || requests.length === 0) return;

        const tasks = requests.map((req)=> ({
            id: String(req.request_id),
            name: req.project_name,
            start: req.created_at.split("T")[0],
            end: req.deadline,
            
            
            custom_class: 
                req.status === "Completed" ? "gantt-completed" :
                req.status === "In Progress" ? "gantt-progress" :
                req.status === "Blocked" ? "gantt-blocked" : "gantt-pending"

        }))
        ganttRef.current.innerHTML ="";

        new Gantt(ganttRef.current, tasks ,
            { 
                view_mode: "Month",
                bar_height: 30,
                padding: 50,
                column_width: 200,
                popup_trigger: "click"
            }
        )
    }, [requests])

    return(
        <div className= "gantt-card">
            <h2>Testing Timeline</h2>
            <div className="gantt-container">
                <div ref={ganttRef}></div>
            </div>
            
        </div>
    );
}

export default GanttChart;