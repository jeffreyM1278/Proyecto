const API_BASE = (import.meta.env.VITE_API_URL || '/api/v1').replace(/\/$/, '');

function getToken() {
  return localStorage.getItem('medcontrol-token');
}

export async function apiRequest(path, options = {}) {
  const headers = new Headers(options.headers || {});
  const token = getToken();

  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body.message || body.error || 'Error al comunicarse con la API');
  }
  return body;
}

export async function login(email, password) {
  const result = await apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  localStorage.setItem('medcontrol-token', result.token);
  return result.user;
}

export function logout() {
  localStorage.removeItem('medcontrol-token');
}
