// frontend/src/api.js
const BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

function headers(userId, isMultipart = false) {
  const h = { "X-User-Id": userId };
  if (!isMultipart) {
    h["Content-Type"] = "application/json";
  }
  return h;
}

export async function createProject(userId, payload) {
  const res = await fetch(`${BASE_URL}/api/projects`, {
    method: "POST",
    headers: headers(userId),
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error((await res.json()).detail || "Failed to create project");
  return res.json();
}

export async function fetchProject(userId, projectId) {
  const res = await fetch(`${BASE_URL}/api/projects/${projectId}`, {
    headers: headers(userId),
  });
  if (!res.ok) throw new Error((await res.json()).detail || "Failed to load project");
  return res.json();
}

export async function createTask(userId, projectId, payload) {
  const res = await fetch(`${BASE_URL}/api/projects/${projectId}/tasks`, {
    method: "POST",
    headers: headers(userId),
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error((await res.json()).detail || "Failed to create task");
  return res.json();
}

export async function uploadProjectFile(userId, projectId, file) {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch(`${BASE_URL}/api/projects/${projectId}/files`, {
    method: "POST",
    headers: headers(userId, true),
    body: formData,
  });
  if (!res.ok) throw new Error((await res.json()).detail || "Failed to upload file");
  return res.json();
}
