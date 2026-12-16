"use client"
import RequestModal from "./RequestModal";
import { useState } from "react";
import { CalendarRange } from "lucide-react";

function Calendar({requests}){
    const [currentDate , setCurrentDate ] = useState(new Date());
    const [selectedRequest , setSelectedRequest] = useState(null);

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const monthName= currentDate.toLocaleString("default", {month: "long"});

    const firstDay = new Date(year, month , 1).getDay();
    const daysInMonth = new Date(year, month + 1 , 0).getDate();

    const days=[];

    const prevMonthDays = new Date(year , month , 0).getDate();

    for( let i= firstDay -1; i>=0; i--){
        days.push( { 
            day:prevMonthDays - i,
            currentMonth: false,
            offset: -1
        })
    }
    for(let i=1; i<= daysInMonth; i++){
        days.push({
            day:i,
            currentMonth: true,
            offset: 0
        })
    }
    let nextDay = 1;

    while(days.length < 42){
        days.push({
            day: nextDay,
            currentMonth: false,
            offset:1
        })
        nextDay++;
    }

    const getRequestsForDay= (day) =>{
        if(!day) return[];

        const dateString = `${year}-${String(month + 1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;

        return requests.filter( (req) => req.deadline === dateString);
    }

    const isToday = (day) => {

        if (!day) return false;

        const today = new Date();

        return (
            today.getDate() === day &&
            today.getMonth() === month &&
            today.getFullYear() === year
        );
    };

    const prevMonth = () =>{
        setCurrentDate(new Date(year, month-1,1));
    }

    const nextMonth = () =>{
        setCurrentDate(new Date(year, month+1,1));
    }
    const goToToday = () =>{
        setCurrentDate(new Date());
    }

   

    return(
        <div>
            <div className= "widget-card" style={{background:"rgba(255, 255, 255, 0.97)"}}>
                <div className= "calendar-header">
                    <h1><CalendarRange size={20}/> {monthName} {year}</h1>

                    <div className="calendar-controls">
                        <button 
                            onClick={prevMonth}
                        >
                            ← Prev
                        </button>

                        <button
                            onClick={goToToday}
                        >
                            Today
                        </button>

                        <button
                            onClick={nextMonth}
                        >
                            Next →
                        </button>
                    </div>
                </div>
                <div className="calendar-wrapper">
                    <div className="day-header">
                        {
                            ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map((day) => (
                                <div 
                                    key={day}
                                    className="calendar-day-header"
                                > {day}</div>
                            ))
                        }
                    </div>
                    <div className="calendar-grid">
                        {
                            days.map((dateObj,index) =>(
                                <div
                                    key={index}
                                    className={`
                                        calendar-cell
                                        ${
                                            isToday(
                                                dateObj.currentMonth
                                                    ? dateObj.day
                                                    : null
                                            )
                                                ? "today-cell"
                                                : ""
                                        }
                                        ${
                                            !dateObj.currentMonth
                                                ? "other-month"
                                                : ""
                                        }
                                    `}
                                >
                                    <>
                                        <div className="day-number">
                                            {dateObj.day}
                                        </div>

                                        {
                                            dateObj.currentMonth
                                                ? getRequestsForDay(dateObj.day).map(
                                                    (req) => (
                                                        <div
                                                            key={req.request_id}
                                                            className="calendar-chip"
                                                            onClick={() => setSelectedRequest(req)}
                                                            style={
                                                                req.status.toLowerCase() === "pending"? { backgroundColor:"#fef3c7",color:"#92400e"}:
                                                                req.status.toLowerCase() === "in progress"? { backgroundColor:"#b8cbf5",color:"#374cb3"}:
                                                                req.status.toLowerCase() === "completed" ? {backgroundColor:"#bdf1bd",color:"#1faa1a"}:                                                               
                                                                req.status.toLowerCase() === "blocked" ? { backgroundColor:"#fccbcb",color:"#b31f1f"}:
                                                                {backgroundColor:"#777"}
                                                                    
                                                            }
                                                        >
                                                            {req.project_name}
                                                        </div>
                                                    )
                                                )
                                            : []
                                        }
                                    </>
                                </div>
                            ))
                        }
                    
                    </div>
                </div>
                <RequestModal
                    request={selectedRequest}
                    onClose={() => setSelectedRequest(null)}
                />
                                
            </div>
            <div>
                <div className="statistics-container">
                    <div className="statistics-widget" style={{borderLeft:'10px solid #fee2e2'}}>
                        <h2 style={{color: '#a12323'}}>Blocked</h2>
                        <p style={{color:"gray"}}>Testing blocked or on hold</p>
                    </div>
                    <div className="statistics-widget" style={{borderLeft:'10px solid #d5dcf8'}}>
                        <h2 style={{color: '#667eea'}}>In Progress</h2>
                        <p style={{color:"gray"}}>Currently being tested</p>
                    </div>
                    <div className="statistics-widget" style={{borderLeft:'10px solid #f7f470'}}>
                        <h2 style={{color: '#b35f2b'}}>Pending</h2>
                        <p style={{color:"gray"}}>Waiting to start</p>
                    </div>
                    <div className="statistics-widget" style={{borderLeft:'10px solid #a7ebbf'}}>
                        <h2 style={{color:'#3b704f'}}>Completed</h2>
                        <p style={{color:"gray"}} >Testing finished</p>
                    </div>
                    
                </div>
            </div>
        </div>
    );
}

export default Calendar;