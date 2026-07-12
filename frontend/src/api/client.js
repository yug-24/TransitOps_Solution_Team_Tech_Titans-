const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

async function request(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    // no body
  }

  if (!res.ok) {
    const message = data?.error || 'Something went wrong. Please try again.';
    const error = new Error(message);
    error.field = data?.field;
    error.status = res.status;
    throw error;
  }

  return data;
}

export function apiClient(token) {
  return {
    get: (path) => request(path, { token }),
    post: (path, body) => request(path, { method: 'POST', body, token }),
    put: (path, body) => request(path, { method: 'PUT', body, token }),
  };
}

export { API_URL };
