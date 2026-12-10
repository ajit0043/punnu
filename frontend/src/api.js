let refreshing = null;

export function formatError(data) {
  if (!data) return "Request failed";
  if (typeof data === "string") return data;
  if (Array.isArray(data)) return data.map(String).join(" ");
  if (data.detail) return String(data.detail);
  return Object.entries(data)
    .map(([key, value]) => {
      const text = Array.isArray(value) ? value.map(String).join(" ") : String(value);
      return key === "non_field_errors" ? text : `${key}: ${text}`;
    })
    .join(" ");
}

async function refreshTokens() {
  const refresh = localStorage.getItem("refresh");
  if (!refresh) return false;
  if (!refreshing) {
    refreshing = (async () => {
      try {
        const response = await fetch("/api/auth/refresh/", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refresh }),
        });
        if (!response.ok) {
          localStorage.removeItem("access");
          localStorage.removeItem("refresh");
          return false;
        }
        const data = await response.json();
        localStorage.setItem("access", data.access);
        if (data.refresh) localStorage.setItem("refresh", data.refresh);
        return true;
      } catch {
        return false;
      } finally {
        refreshing = null;
      }
    })();
  }
  return refreshing;
}

export async function api(path, { method = "GET", body, auth = true } = {}) {
  const execute = async () => {
    const headers = {};
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (auth) {
      const token = localStorage.getItem("access");
      if (token) headers.Authorization = `Bearer ${token}`;
    }
    try {
      return await fetch(path, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw new Error("Cannot reach the API. Start the backend and try again.");
    }
  };

  let response = await execute();
  if (response.status === 401 && auth && !path.includes("/api/auth/")) {
    const refreshed = await refreshTokens();
    if (refreshed) response = await execute();
  }

  if (response.status === 204) return null;
  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { detail: text };
    }
  }
  if (!response.ok) {
    const error = new Error(formatError(data) || `Request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }
  return data;
}
