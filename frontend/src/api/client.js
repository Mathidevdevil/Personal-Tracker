const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';
const TOKEN_KEY = 'plan_tracker_token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export async function apiRequest(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error('Cannot reach the Plan Tracker backend API. Please try again in a few seconds (the free server may be waking up).');
  }

  if (response.status === 204) {
    return null;
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const fallbackMessage =
      response.status === 502 || response.status === 503 || response.status === 504 || !data
        ? `Backend API is not responding (HTTP ${response.status}). Make sure Spring Boot is running on http://localhost:8081 and MySQL is started.`
        : `Request failed (${response.status})`;
    const error = new Error(data?.message || fallbackMessage);
    error.status = response.status;
    error.errors = data?.errors || null;
    throw error;
  }

  return data;
}
