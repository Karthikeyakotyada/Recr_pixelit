const rawBase = import.meta.env.VITE_API_BASE_URL || '/api/v1';
export const API_BASE_URL = rawBase.replace(/\/+$/, '');

const TOKEN_KEY = 'pixelit_recr_admin_token';

export function getStoredAdminToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredAdminToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // ignore storage failures
  }
}

export async function apiRequest(path, options = {}) {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${API_BASE_URL}${cleanPath}`;

  const headers = { ...(options.headers || {}) };
  if (!(options.body instanceof FormData) && options.body !== undefined && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (options.auth) {
    const token = getStoredAdminToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const fetchOpts = {
    method: options.method || 'GET',
    headers,
    credentials: 'include',
  };

  if (options.body !== undefined) {
    fetchOpts.body =
      options.body instanceof FormData || typeof options.body === 'string'
        ? options.body
        : JSON.stringify(options.body);
  }

  let res;
  try {
    res = await fetch(url, fetchOpts);
  } catch {
    const err = new Error('Unable to reach server. Please check your connection and try again.');
    err.status = 0;
    throw err;
  }

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await res.json()
    : { success: res.ok, message: await res.text() };

  if (!res.ok) {
    if (res.status === 401 && options.auth) {
      setStoredAdminToken('');
      window.dispatchEvent(new CustomEvent('pixelit_recr_auth_expired'));
    }
    const err = new Error(data?.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.errors = data?.errors || null;
    err.data = data;
    throw err;
  }

  return data;
}

export const api = {
  get: (path, opts) => apiRequest(path, { ...opts, method: 'GET' }),
  post: (path, body, opts) => apiRequest(path, { ...opts, method: 'POST', body }),
  patch: (path, body, opts) => apiRequest(path, { ...opts, method: 'PATCH', body }),
  delete: (path, opts) => apiRequest(path, { ...opts, method: 'DELETE' }),
};
