import { useState , useEffect } from "react";
import { toast } from "sonner";
import { Folders,FolderPlus, UserPlus, Users , Trash2} from "lucide-react";
function Configuration({ user }) {
  const activeUser =
    user || JSON.parse(sessionStorage.getItem("user") || "null");

  const [users, setUsers] = useState([]);
  const [projects , setProjects] = useState([]);
  const [roleFilter , setRoleFilter] = useState("");
  const [managingProject, setManagingProject] = useState(null);
  const [managingMemberIds, setManagingMemberIds] = useState([]);
  const [savingMembers, setSavingMembers] = useState(false);
  const [userData, setUserData] = useState({
    role: "user",
    name: "",
    email: "",
    password: "",
  });
  

  const [projectData , setProjectData] = useState({
    project_name:"",
    project_lead:"",
    member_ids: [],
  })

  useEffect(()=>{
    fetch(`${import.meta.env.VITE_API_URL}/users/`)
    .then((res)=> res.json())
    .then((data)=>setUsers(data))
    .catch((err)=>{
      console.log(err);
      toast.error("Failed to load users")
    })

    fetch(`${import.meta.env.VITE_API_URL}/users/projects`)
    .then((res)=> res.json())
    .then((data)=>setProjects(data))
    .catch((err)=>{
      console.log(err);
      toast.error("Failed to load Projects")
    })


  },[])

  const handleUserChange = (e) => {
    setUserData({
      ...userData,
      [e.target.name]: e.target.value,
    });
  };
  

  const handleUserSubmit = async (e) => {
    e.preventDefault();

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/users/user`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(userData),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to create user");
      }

      const data = await response.json();
      setUsers((prev) => [...prev, data]);
      toast.success(`User created successfully: ${data.name}`);

      setUserData({
        role: "user",
        name: "",
        email: "",
        password: "",
      });
    } catch (error) {
      console.error(error);
      toast.error("User creation failed");
    }
  };

  const handleProjectChange = (e) =>{
    setProjectData({
      ...projectData, [e.target.name]: e.target.value,
    })
  }

  const handleMemberSelect = (e) => {
    const selectedId = Number(e.target.value);

    if(!selectedId) return;

    if(!projectData.member_ids.includes(selectedId)){
      setProjectData((prev) => ({
        ...prev, member_ids:[...prev.member_ids, selectedId],
      }))
    }
  }

  const removeMember = (memberId) => {
    setProjectData((prev)=> ({
      ...prev , member_ids: prev.member_ids.filter((id)=> id !== memberId)
    }))
  }

  const handleProjectSubmit = async(e) => {
    e.preventDefault();

    try{
      const response= await fetch(
        `${import.meta.env.VITE_API_URL}/users/projects`,
        {
          method:"POST",
          headers:{
            "Content-Type":"application/json",
          },
          body: JSON.stringify(projectData),
        }
      );

      if(!response.ok){
        throw new Error("Project creation failed");
      }
      const data = await response.json();

      setProjects((prev) => [...prev, data]);
      toast.success(data.message || "Project created");

      setProjectData({
        project_name:"",
        project_lead:"",
        member_ids: [],
      });
    } catch(error){
      console.error(error);
      toast.error("Project creation failed");
    }
  }

  const filteredUsers= users.filter((user)=>{
    const roleMatch = roleFilter === "" || user.role.toLowerCase().replace(" ","") === roleFilter ;
    return roleMatch
  }) ;

  const deleteUser = async (user) =>{
    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/users/${user.user_id}`,
        {
          method: "DELETE",
          
        }
      );

      if (!response.ok) {
        throw new Error("Failed to delete user");
      }

      const data = await response.json();
      setUsers((prev)=> prev.filter((u) => u.user_id !== user.user_id));
      toast.success(data.message);

    } catch (error) {
      console.error(error);
      toast.error("User Deletion failed");
    }
  };

  const deleteProject = async(projectId) => {
    try {
      const response = await fetch( `${import.meta.env.VITE_API_URL}/users/projects/${projectId}`,
        {
          method:"DELETE",
        }
      );

      if(!response.ok){
        throw new Error("Delete failed")
      }
      setProjects( projects.filter((project) => project.project_id !== projectId));

      toast.success("Project deleted");

    } catch(error){
      console.error(error);
      toast.error("Failed to delte project");
    }
  }

  const testerUsers = users.filter(
    (u) => (u.role || "").trim().toLowerCase() === "tester"
  );
  const nonTesterUsers = users.filter(
    (u) => (u.role || "").trim().toLowerCase() !== "tester"
  );

  const toggleProjectMember = (userId) => {
    setProjectData((prev) => {
      const exists = prev.member_ids.includes(userId);
      return {
        ...prev,
        member_ids: exists
          ? prev.member_ids.filter((id) => id !== userId)
          : [...prev.member_ids, userId],
      };
    });
  };

  const toggleManagingMember = (userId) => {
    setManagingMemberIds((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  };

  const openManageMembers = (project) => {
    setManagingProject(project);
    setManagingMemberIds(
      Array.isArray(project.member_ids)
        ? [...new Set(project.member_ids)]
        : []
    );
  };

  const handleSaveMembers = async (e) => {
    e.preventDefault();
    if (!managingProject) return;

    setSavingMembers(true);
    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/users/projects/${managingProject.project_id}/members`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            "X-User-Id": String(activeUser?.user_id || ""),
          },
          body: JSON.stringify({ member_ids: managingMemberIds }),
        }
      );

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.detail || "Failed to update project members");
      }

      const updatedProject = await response.json();
      setProjects((prev) =>
        prev.map((p) =>
          p.project_id === updatedProject.project_id ? updatedProject : p
        )
      );
      toast.success("Project members updated");
      setManagingProject(null);
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Failed to update project members");
    } finally {
      setSavingMembers(false);
    }
  };


  return (
    <>
      <div style={{display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:"10px", width:"100%"}}>
        <div className="panel">
          <div className="panel-header"><div>Add User</div> <UserPlus size={20}/></div>

          <div className="panel-body">
            <form onSubmit={handleUserSubmit}>
              <label>User Type</label>
              <select
                name="role"
                value={userData.role}
                onChange={handleUserChange}
                required
              >
                <option value="user">User</option>
                <option value="tester">Tester</option>
                <option value="admin">Admin</option>
              </select>

              <label>Name</label>
              <input
                type="text"
                name="name"
                value={userData.name}
                onChange={handleUserChange}
                required
                placeholder="Enter Name"
              />

              <label>Email</label>
              <input
                type="email"
                name="email"
                value={userData.email}
                onChange={handleUserChange}
                required
                placeholder="Enter Email"
              />

              <label>Password</label>
              <input
                type="password"
                name="password"
                value={userData.password}
                onChange={handleUserChange}
                required
                placeholder="Enter Password"
              />

              <button type="submit" className="submit-btn">
                Create User
              </button>
            </form>
          </div>
        </div>
        <div className="panel">
          <div className="panel-header"><div>Create Project</div> <FolderPlus size={20}/></div>

          <div className="panel-body">
            <form onSubmit={handleProjectSubmit}>
              

              <label>Project Name</label>
              <input
                type="text"
                name="project_name"
                value={projectData.project_name}
                onChange={handleProjectChange}
                required
                placeholder="Enter Name"
              />

              <label>Project Lead</label>
              <select 
                name="project_lead"
                value={projectData.project_lead}
                onChange={handleProjectChange}
                required
              >
                <option value="">Select Lead</option>
                { users.map((user)=> (
                  <option key={user.user_id} value ={user.user_id}>{user.name}</option>
                ))}
              </select>

              <label>Assign Testers</label>
              <div className="checkbox-pill-group">
                {testerUsers.length === 0 ? (
                  <span className="request-form-helper">
                    No active tester accounts found.
                  </span>
                ) : (
                  testerUsers.map((tester) => (
                    <label key={tester.user_id} className="checkbox-pill">
                      <input
                        type="checkbox"
                        checked={projectData.member_ids.includes(tester.user_id)}
                        onChange={() => toggleProjectMember(tester.user_id)}
                      />
                      <span>{tester.name}</span>
                    </label>
                  ))
                )}
              </div>

              <label>Assign members</label>
              <select onChange={handleMemberSelect} value="">
                <option value="">Select Members</option>
                {nonTesterUsers
                  .filter(
                  (user)=> !projectData.member_ids.includes(user.user_id)

                ).map((user)=>(
                  <option key={user.user_id} value={user.user_id}>{user.name} ({user.role})</option>
                ))}
              </select>

              <div className="selected-members">
                {projectData.member_ids.map((memberId) =>{
                  const member = users.find((u) => u.user_id === memberId)

                  return(
                    <div key={memberId} className="member-chip">
                      <span>{member ? `${member.name} (${member.role})` : `User #${memberId}`}</span>
                      <button
                        type="button"
                        className="remove-member"
                        onClick={()=> removeMember(memberId)}
                      >×</button>
                    </div>
                  )
                })}
              </div>

              
              <div style={{alignContent:"end"}}>
                <button type="submit" className="submit-btn">
                  Create Project
                </button>
              </div>
              
            </form>
          </div>
        </div>
      </div>

      
      <div className="panel" style={{ marginTop: "25px" }}>
        <div className="panel-header"><div>Existing Users</div> <Users size={20}/></div>
        <div className="filters" style={{ alignContent:"center",padding:"20px 20px 0px 20px"}}>
          <h4 style={{margin:"0",padding:"12px 0px"}}>Search by role :</h4>
          <select

            style={{maxWidth:"200px",maxHeight:"65px"}}
            value={roleFilter}
            onChange={(e)=> setRoleFilter(e.target.value)}
          >
            <option value="">All</option>
            <option value="admin">Admin</option>
            <option value="user">User</option>
            <option value="tester">Tester</option>
          </select>
        </div>
              
        <div className="panel-body">
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>User ID</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ fontSize:"30px",textAlign: "center" }}>
                      No users found
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((user) => (
                    <tr key={user.user_id}>
                      <td>{user.user_id}</td>
                      <td>{user.name}</td>
                      <td>{user.email}</td>
                      <td style={{ textAlign: "center" }}><span className={`role-badge ${user.role}`}>{user.role.toUpperCase()}</span></td>
                      <td style={{ textAlign: "center" }}>
                        <button
                            className="delete-btn"
                            
                            onClick={()=> deleteUser(user)}
                            
                        ><Trash2 size={20} /></button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="panel" style={{ marginTop: "25px" }}>
        <div className="panel-header"><div>Existing Projects</div> <Folders size={20}/></div>
        <div className="panel-body">
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Project ID</th>
                  <th>Project Name</th>
                  <th>Project Lead</th>
                  <th>Assigned Members & Testers</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {projects.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{fontSize:"30px", textAlign: "center" }}>
                      No Projects found
                    </td>
                  </tr>
                ) : (
                  projects.map((project) => {

                    const leadUser = users.find((user)=> user.user_id === project.project_lead)
                    const assignedMemberUsers = (project.member_ids || [])
                      .map((id) => users.find((u) => u.user_id === id))
                      .filter(Boolean);

                    return (
                      <tr key={project.project_id}>
                        <td>{project.project_id}</td>
                        <td>{project.project_name}</td>
                        <td>{project.project_lead_name || leadUser?.name || "Loading..."}</td>
                        <td>
                          {assignedMemberUsers.length === 0 ? (
                            <span className="unassigned-badge">No members assigned</span>
                          ) : (
                            <div className="project-members-cell">
                              {assignedMemberUsers.map((m) => (
                                <span
                                  key={m.user_id}
                                  className={
                                    m.role === "tester"
                                      ? "tester-badge"
                                      : "member-role-badge"
                                  }
                                >
                                  {m.name} ({m.role})
                                </span>
                              ))}
                            </div>
                          )}
                        </td>
                        <td>
                          <div className="action-buttons">
                            <button
                              type="button"
                              className="assign-btn"
                              title="Manage Project Members & Testers"
                              aria-label={`Manage members for ${project.project_name}`}
                              onClick={() => openManageMembers(project)}
                            >
                              <UserPlus size={16} />
                              <span>Manage Testers</span>
                            </button>
                            <button
                              type="button"
                              className="delete-btn"
                              onClick={()=> deleteProject(project.project_id)}
                            ><Trash2 size={20} /></button>
                          </div>
                        </td>        
                        
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {managingProject && (
        <div
          className="modal-overlay"
          onClick={() => setManagingProject(null)}
        >
          <div
            className="modal-box assign-modal-box"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="panel-header">
              Manage Members & Testers — {managingProject.project_name}
            </div>
            <form className="assign-modal-form" onSubmit={handleSaveMembers}>
              <div className="assign-modal-body">
                <div className="manage-section">
                  <label>Assign Testers ({testerUsers.length} available)</label>
                  <div className="checkbox-list-box">
                    {testerUsers.length === 0 ? (
                      <span className="request-form-helper">
                        No active tester accounts found.
                      </span>
                    ) : (
                      testerUsers.map((tester) => (
                        <label
                          key={tester.user_id}
                          className="checkbox-list-item"
                        >
                          <input
                            type="checkbox"
                            checked={managingMemberIds.includes(tester.user_id)}
                            onChange={() =>
                              toggleManagingMember(tester.user_id)
                            }
                          />
                          <span>
                            <strong>{tester.name}</strong> ({tester.email})
                          </span>
                        </label>
                      ))
                    )}
                  </div>
                </div>

                <div className="manage-section" style={{ marginTop: "14px" }}>
                  <label htmlFor="manage-project-members-select">
                    Project Members (Users / Leads)
                  </label>
                  <select
                    id="manage-project-members-select"
                    value=""
                    onChange={(e) => {
                      const id = Number(e.target.value);
                      if (id && !managingMemberIds.includes(id)) {
                        setManagingMemberIds((prev) => [...prev, id]);
                      }
                    }}
                  >
                    <option value="">Add User / Lead</option>
                    {nonTesterUsers
                      .filter((u) => !managingMemberIds.includes(u.user_id))
                      .map((u) => (
                        <option key={u.user_id} value={u.user_id}>
                          {u.name} ({u.role})
                        </option>
                      ))}
                  </select>

                  <div className="selected-members">
                    {managingMemberIds.length === 0 ? (
                      <span className="request-form-helper">
                        No members or testers assigned yet.
                      </span>
                    ) : (
                      managingMemberIds.map((memberId) => {
                        const member = users.find((u) => u.user_id === memberId);
                        return (
                          <div key={memberId} className="member-chip">
                            <span>
                              {member
                                ? `${member.name} (${member.role})`
                                : `User #${memberId}`}
                            </span>
                            <button
                              type="button"
                              className="remove-member"
                              onClick={() =>
                                setManagingMemberIds((prev) =>
                                  prev.filter((id) => id !== memberId)
                                )
                              }
                            >
                              ×
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

              <div className="request-form-footer">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => setManagingProject(null)}
                  disabled={savingMembers}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="submit-btn request-submit-btn"
                  disabled={savingMembers}
                >
                  {savingMembers ? "Saving..." : "Save Members"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );

}

export default Configuration;
