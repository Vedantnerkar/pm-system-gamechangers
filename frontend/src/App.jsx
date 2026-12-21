// frontend/src/App.jsx
import { useState } from "react";
import {
  createProject,
  createTask,
  fetchProject,
  uploadProjectFile,
} from "./api";

export default function App() {
  const [userId, setUserId] = useState("alice@example.com");
  const [projectName, setProjectName] = useState("");
  const [projectDesc, setProjectDesc] = useState("");
  const [lookupId, setLookupId] = useState("");
  const [project, setProject] = useState(null);

  const [taskTitle, setTaskTitle] = useState("");
  const [taskStatus, setTaskStatus] = useState("todo");
  const [selectedFile, setSelectedFile] = useState(null);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const notify = (msg) => {
    setError("");
    setMessage(msg);
  };

  const fail = (err) => {
    setMessage("");
    setError(err.message || "Unexpected error");
  };

  async function handleCreateProject(e) {
    e.preventDefault();
    try {
      const created = await createProject(userId, {
        name: projectName,
        description: projectDesc,
      });
      setProject({ ...created, tasks: [], files: [] });
      setLookupId(String(created.id));
      setProjectName("");
      setProjectDesc("");
      notify(`Created project #${created.id}`);
    } catch (err) {
      fail(err);
    }
  }

  async function handleFetchProject(e) {
    e.preventDefault();
    try {
      const data = await fetchProject(userId, Number(lookupId));
      setProject(data);
      notify(`Loaded project #${data.id}`);
    } catch (err) {
      fail(err);
    }
  }

  async function handleCreateTask(e) {
    e.preventDefault();
    if (!project) return;
    try {
      await createTask(userId, project.id, {
        title: taskTitle,
        status: taskStatus,
        assignee_id: userId,
      });
      const updated = await fetchProject(userId, project.id);
      setProject(updated);
      setTaskTitle("");
      notify("Task added");
    } catch (err) {
      fail(err);
    }
  }

  async function handleFileUpload(e) {
    e.preventDefault();
    if (!project || !selectedFile) return;
    try {
      await uploadProjectFile(userId, project.id, selectedFile);
      const updated = await fetchProject(userId, project.id);
      setProject(updated);
      setSelectedFile(null);
      notify("File uploaded");
    } catch (err) {
      fail(err);
    }
  }

  return (
    <main style={{ maxWidth: 860, margin: "2rem auto", fontFamily: "sans-serif" }}>
      <h1>Project Management Workspace</h1>

      <div style={{ marginBottom: "1rem" }}>
        <label>
          Active User (simulate multiple users):{" "}
          <input value={userId} onChange={(e) => setUserId(e.target.value)} />
        </label>
      </div>

      {message && <p style={{ color: "green" }}>{message}</p>}
      {error && <p style={{ color: "crimson" }}>{error}</p>}

      <section style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
        <form onSubmit={handleCreateProject}>
          <h2>Create Project</h2>
          <input
            placeholder="Project name"
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            required
          />
          <br />
          <textarea
            placeholder="Description"
            value={projectDesc}
            onChange={(e) => setProjectDesc(e.target.value)}
          />
          <br />
          <button type="submit">Create</button>
        </form>

        <form onSubmit={handleFetchProject}>
          <h2>Fetch Project Details</h2>
          <input
            type="number"
            placeholder="Project ID"
            value={lookupId}
            onChange={(e) => setLookupId(e.target.value)}
            required
          />
          <button type="submit">Fetch</button>
        </form>
      </section>

      {project && (
        <section style={{ marginTop: "2rem", borderTop: "1px solid #ccc", paddingTop: "1rem" }}>
          <h2>
            #{project.id} — {project.name}
          </h2>
          <p>{project.description}</p>
          <p>
            <strong>Owner:</strong> {project.owner_id}
          </p>

          <form onSubmit={handleCreateTask} style={{ marginBottom: "1.5rem" }}>
            <h3>Add Task</h3>
            <input
              placeholder="Task title"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              required
            />
            <select value={taskStatus} onChange={(e) => setTaskStatus(e.target.value)}>
              <option value="todo">todo</option>
              <option value="in_progress">in_progress</option>
              <option value="done">done</option>
            </select>
            <button type="submit">Add Task</button>
          </form>

          <h3>Tasks ({project.tasks.length})</h3>
          <ul>
            {project.tasks.map((t) => (
              <li key={t.id}>
                [{t.status}] {t.title} — <em>{t.assignee_id}</em>
              </li>
            ))}
          </ul>

          <form onSubmit={handleFileUpload} style={{ marginTop: "1.5rem" }}>
            <h3>Upload File</h3>
            <input type="file" onChange={(e) => setSelectedFile(e.target.files?.[0] || null)} />
            <button type="submit" disabled={!selectedFile}>
              Upload
            </button>
          </form>

          <h3>Files ({project.files.length})</h3>
          <ul>
            {project.files.map((f) => (
              <li key={f.id}>
                {f.original_name} ({f.size_bytes} bytes)
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
