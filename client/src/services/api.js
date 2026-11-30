const API_BASE = '/api';

export function getStoredToken() {
  return localStorage.getItem('placement_token');
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem('placement_token', token);
  } else {
    localStorage.removeItem('placement_token');
  }
}

async function request(endpoint, { method = 'GET', body, params } = {}) {
  const url = new URL(`${API_BASE}${endpoint}`, window.location.origin);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    });
  }

  const headers = { 'Content-Type': 'application/json' };
  const token = getStoredToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(url.pathname + url.search, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });

  const payload = await response.json().catch(() => ({
    success: false,
    message: 'Invalid JSON response from server'
  }));

  if (!response.ok) {
    const error = new Error(payload.message || `Request failed (${response.status})`);
    error.status = response.status;
    error.details = payload.details;
    throw error;
  }

  return payload;
}

export const api = {
  auth: {
    login: (credentials) => request('/auth/login', { method: 'POST', body: credentials }),
    register: (data) => request('/auth/register', { method: 'POST', body: data }),
    me: () => request('/auth/me')
  },
  dashboard: {
    stats: () => request('/dashboard/stats')
  },
  students: {
    list: (params) => request('/students', { params }),
    get: (id) => request(`/students/${id}`),
    create: (data) => request('/students', { method: 'POST', body: data }),
    update: (id, data) => request(`/students/${id}`, { method: 'PUT', body: data }),
    remove: (id) => request(`/students/${id}`, { method: 'DELETE' })
  },
  companies: {
    list: (params) => request('/companies', { params }),
    get: (id) => request(`/companies/${id}`),
    create: (data) => request('/companies', { method: 'POST', body: data }),
    update: (id, data) => request(`/companies/${id}`, { method: 'PUT', body: data }),
    remove: (id) => request(`/companies/${id}`, { method: 'DELETE' })
  },
  jobs: {
    list: (params) => request('/jobs', { params }),
    get: (id) => request(`/jobs/${id}`),
    create: (data) => request('/jobs', { method: 'POST', body: data }),
    update: (id, data) => request(`/jobs/${id}`, { method: 'PUT', body: data }),
    remove: (id) => request(`/jobs/${id}`, { method: 'DELETE' })
  },
  applications: {
    list: (params) => request('/applications', { params }),
    get: (id) => request(`/applications/${id}`),
    create: (data) => request('/applications', { method: 'POST', body: data }),
    update: (id, data) => request(`/applications/${id}`, { method: 'PUT', body: data }),
    remove: (id) => request(`/applications/${id}`, { method: 'DELETE' })
  }
};
