import { useState, useEffect } from "react";
import { FileCog } from "lucide-react";
import { toast } from "sonner";

const INITIAL_FORM_DATA = {
  project_id: "",
  project_name: "",
  project_lead: "",
  email: "",
  priority: "",
  testing_type: "",
  description: "",
  deadline: "",
};

function RequestForm({ setRequests, user, onClose }) {
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [projects, setProjects] = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [projectsError, setProjectsError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!user?.user_id) {
      return;
    }

    const controller = new AbortController();

    fetch(`${import.meta.env.VITE_API_URL}/users/${user.user_id}/projects`, {
      signal: controller.signal,
      headers: {
        "X-User-Id": String(user.user_id),
      },
    })
      .then(async (res) => {
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.detail || "Failed to load assigned projects");
        }
        return res.json();
      })
      .then((data) => {
        setProjects(Array.isArray(data) ? data : []);
        setProjectsError("");
      })
      .catch((error) => {
        if (error.name === "AbortError") return;
        console.error(error);
        setProjects([]);
        setProjectsError(error.message || "Failed to load assigned projects");
        toast.error("Failed to load assigned projects");
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoadingProjects(false);
        }
      });

    return () => controller.abort();
  }, [user?.user_id]);

  const today = new Date().toISOString().split("T")[0];

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleProjectChange = (e) => {
    const selectedId = e.target.value;
    if (!selectedId) {
      setFormData((prev) => ({
        ...prev,
        project_id: "",
        project_name: "",
        project_lead: "",
      }));
      return;
    }

    const selectedProject = projects.find(
      (project) => String(project.project_id) === selectedId
    );

    if (!selectedProject) return;

    setFormData((prev) => ({
      ...prev,
      project_id: String(selectedProject.project_id),
      project_name: selectedProject.project_name,
      project_lead: selectedProject.project_lead_name || "",
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.project_id) {
      toast.error("Please select an assigned project");
      return;
    }

    const selectedDate = new Date(formData.deadline);
    const currentDate = new Date();

    currentDate.setHours(0, 0, 0, 0);
    if (selectedDate < currentDate) {
      toast.error("Deadline cannot be before today");
      return;
    }

    const payload = {
      project_id: Number(formData.project_id),
      project_name: formData.project_name,
      project_lead: formData.project_lead,
      email: formData.email,
      priority: formData.priority,
      testing_type: formData.testing_type,
      description: formData.description,
      deadline: formData.deadline,
      created_by: user.user_id,
    };

    setSubmitting(true);
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/requests`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-User-Id": String(user.user_id),
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.detail || "Failed to submit");
      }

      const data = await response.json();
      setRequests((prev) => [data, ...prev]);

      toast.success(
        `Request Submitted Successfully!\nRequest ID: ${data.request_id}`
      );

      setFormData(INITIAL_FORM_DATA);
      onClose();
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Submission failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="panel request-form-panel">
      <div className="panel-header">
        <div>Request Testing</div>
        <FileCog size={20} />
      </div>

      <form className="request-form" onSubmit={handleSubmit}>
        <div className="request-form-body">
          <div className="request-form-grid">
            <div className="request-form-field">
              <label htmlFor="project-name-select">Project Name</label>
              <select
                id="project-name-select"
                name="project_id"
                value={formData.project_id}
                onChange={handleProjectChange}
                disabled={loadingProjects || !!projectsError || projects.length === 0}
                required
              >
                {loadingProjects ? (
                  <option value="">Loading assigned projects...</option>
                ) : projectsError ? (
                  <option value="">Unable to load projects</option>
                ) : projects.length === 0 ? (
                  <option value="">No projects assigned to your account.</option>
                ) : (
                  <>
                    <option value="">Select a project</option>
                    {projects.map((project) => (
                      <option
                        key={project.project_id}
                        value={String(project.project_id)}
                      >
                        {project.project_name}
                      </option>
                    ))}
                  </>
                )}
              </select>
              {!loadingProjects && projectsError && (
                <p className="request-form-helper error" role="alert">
                  {projectsError}
                </p>
              )}
              {!loadingProjects && !projectsError && projects.length === 0 && (
                <p className="request-form-helper" role="status">
                  No projects assigned to your account.
                </p>
              )}
            </div>

            <div className="request-form-field">
              <label htmlFor="project-lead-input">Project Lead</label>
              <input
                id="project-lead-input"
                type="text"
                name="project_lead"
                placeholder="Lead"
                value={formData.project_lead}
                readOnly
              />
            </div>

            <div className="request-form-field">
              <label htmlFor="requester-email-input">Email</label>
              <input
                id="requester-email-input"
                type="email"
                name="email"
                placeholder="your.email@company.com"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="request-form-field">
              <label htmlFor="priority-select">Priority Level</label>
              <select
                id="priority-select"
                name="priority"
                value={formData.priority}
                onChange={handleChange}
                required
              >
                <option value="">Select Priority</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>

            <div className="request-form-field">
              <label htmlFor="testing-type-select">Testing Type</label>
              <select
                id="testing-type-select"
                name="testing_type"
                value={formData.testing_type}
                onChange={handleChange}
                required
              >
                <option value="">Select Testing Type</option>
                <option value="Functional Testing">Functional Testing</option>
                <option value="Security Testing">Security Testing</option>
                <option value="UAT">User Acceptance Testing</option>
                <option value="Performance Testing">Performance Testing</option>
                <option value="Regression Testing">Regression Testing</option>
              </select>
            </div>

            <div className="request-form-field">
              <label htmlFor="deadline-input">Target Testing Deadline</label>
              <input
                id="deadline-input"
                type="date"
                name="deadline"
                value={formData.deadline}
                onChange={handleChange}
                min={today}
                required
              />
            </div>

            <div className="request-form-field request-form-full">
              <label htmlFor="description-input">
                Test Requirements Description
              </label>
              <textarea
                id="description-input"
                name="description"
                placeholder="Describe what needs to be tested..."
                value={formData.description}
                onChange={handleChange}
                required
              />
            </div>
          </div>
        </div>

        <div className="request-form-footer">
          <button
            type="button"
            className="cancel-btn"
            onClick={onClose}
            disabled={submitting}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="submit-btn request-submit-btn"
            disabled={
              submitting || loadingProjects || !!projectsError || projects.length === 0
            }
          >
            {submitting ? "Submitting..." : "Submit Request"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default RequestForm;
