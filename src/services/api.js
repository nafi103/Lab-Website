const TOKEN_STORAGE_KEY = 'lab_admin_bearer_token';

export const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5001').replace(
  /\/+$/,
  ''
);

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota / private mode errors
  }
}

function buildQuery(params = {}) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '' && value !== 'all') {
      searchParams.set(key, String(value));
    }
  });
  const qs = searchParams.toString();
  return qs ? `?${qs}` : '';
}

export async function apiRequest(endpoint, options = {}) {
  const { method = 'GET', body, headers = {}, signal, isFormData = false } = options;

  const requestHeaders = { ...headers };
  if (!isFormData && body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  const token = getStoredToken();
  if (token && !requestHeaders.Authorization) {
    requestHeaders.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method,
    headers: requestHeaders,
    credentials: 'include',
    body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
    signal,
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : await response.text().catch(() => null);

  if (!response.ok) {
    const message =
      (data && typeof data === 'object' && data.message) ||
      `Request failed (${response.status})`;
    const err = new Error(message);
    err.status = response.status;
    err.details = data && typeof data === 'object' ? data.errors : undefined;
    throw err;
  }

  return data;
}

export const authApi = {
  login: async (credentials) => {
    const res = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: credentials,
    });
    if (res?.token) setStoredToken(res.token);
    return res;
  },
  logout: async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } finally {
      setStoredToken(null);
    }
  },
  me: () => apiRequest('/api/auth/me'),
  changePassword: (payload) =>
    apiRequest('/api/auth/password', { method: 'PUT', body: payload }),
  listUsers: () => apiRequest('/api/auth/users'),
  createUser: (payload) =>
    apiRequest('/api/auth/users', { method: 'POST', body: payload }),
  updateUser: (id, payload) =>
    apiRequest(`/api/auth/users/${id}`, { method: 'PATCH', body: payload }),
  deleteUser: (id) => apiRequest(`/api/auth/users/${id}`, { method: 'DELETE' }),
};

export const peopleApi = {
  list: (params, signal) => apiRequest(`/api/people${buildQuery(params)}`, { signal }),
  get: (id, signal) => apiRequest(`/api/people/${id}`, { signal }),
  create: (payload) => apiRequest('/api/people', { method: 'POST', body: payload }),
  update: (id, payload) =>
    apiRequest(`/api/people/${id}`, { method: 'PUT', body: payload }),
  remove: (id) => apiRequest(`/api/people/${id}`, { method: 'DELETE' }),
};

export const newsApi = {
  list: (params, signal) => apiRequest(`/api/news${buildQuery(params)}`, { signal }),
  categories: (signal) => apiRequest('/api/news/categories/all', { signal }),
  get: (id, signal) => apiRequest(`/api/news/${id}`, { signal }),
  create: (payload) => apiRequest('/api/news', { method: 'POST', body: payload }),
  update: (id, payload) =>
    apiRequest(`/api/news/${id}`, { method: 'PUT', body: payload }),
  remove: (id) => apiRequest(`/api/news/${id}`, { method: 'DELETE' }),
};

export const publicationsApi = {
  list: (params, signal) =>
    apiRequest(`/api/publications${buildQuery(params)}`, { signal }),
  stats: (signal) => apiRequest('/api/publications/stats/summary', { signal }),
  get: (id, signal) => apiRequest(`/api/publications/${id}`, { signal }),
  create: (payload) =>
    apiRequest('/api/publications', { method: 'POST', body: payload }),
  update: (id, payload) =>
    apiRequest(`/api/publications/${id}`, { method: 'PUT', body: payload }),
  remove: (id) => apiRequest(`/api/publications/${id}`, { method: 'DELETE' }),
};

export const settingsApi = {
  get: (signal) => apiRequest('/api/settings', { signal }),
  update: (payload) => apiRequest('/api/settings', { method: 'PUT', body: payload }),
};

export const uploadApi = {
  status: () => apiRequest('/api/upload/status'),
  uploadFile: (file, folder = 'uploads') => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', folder);
    return apiRequest('/api/upload', {
      method: 'POST',
      body: formData,
      isFormData: true,
    });
  },
};

// Public Crossref lookup for DOI autofill in Admin Publications manager
export async function fetchMetadataByDoi(rawDoi) {
  const cleanDoi = String(rawDoi)
    .trim()
    .replace(/^https?:\/\/(dx\.)?doi\.org\//i, '');
  if (!cleanDoi) throw new Error('Please enter a DOI first');

  const response = await fetch(
    `https://api.crossref.org/works/${encodeURIComponent(cleanDoi)}`
  );
  if (!response.ok) {
    throw new Error('Could not find metadata for this DOI on Crossref');
  }
  const json = await response.json();
  const item = json.message || {};

  const typeMap = {
    'journal-article': 'Journal Article',
    'proceedings-article': 'Conference Paper',
    'book-chapter': 'Book Chapter',
    'posted-content': 'Preprint',
  };

  const issuedParts =
    item.published?.['date-parts']?.[0] ||
    item['published-print']?.['date-parts']?.[0] ||
    item['published-online']?.['date-parts']?.[0] ||
    item.created?.['date-parts']?.[0];

  const authors = (item.author || []).map((a) => ({
    name: [a.given, a.family].filter(Boolean).join(' ').trim() || a.name || 'Unknown',
    isLabMember: false,
  }));

  return {
    title: Array.isArray(item.title) ? item.title[0] : item.title || '',
    journal: Array.isArray(item['container-title'])
      ? item['container-title'][0]
      : item['container-title'] || '',
    year: issuedParts?.[0] || new Date().getFullYear(),
    volume: item.volume || '',
    issue: item.issue || '',
    pages: item.page || '',
    doi: cleanDoi,
    type: typeMap[item.type] || 'Journal Article',
    abstract: item.abstract ? item.abstract.replace(/<[^>]+>/g, '').trim() : '',
    citationCount: typeof item['is-referenced-by-count'] === 'number'
      ? item['is-referenced-by-count']
      : 0,
    authors,
  };
}
