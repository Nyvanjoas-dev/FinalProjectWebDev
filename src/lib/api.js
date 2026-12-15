// ============================================================================
// EMFBAI — API client
// ----------------------------------------------------------------------------
// Used only when VITE_API_URL is defined. Without it the app keeps its existing
// in-memory demo behaviour, so both modes share the same UI and actions.
// ============================================================================

const TOKEN_KEY = 'emfbai_token';

const rawBaseUrl = (import.meta.env.VITE_API_URL || '').trim();
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '');
export const isApiMode = API_BASE_URL.length > 0;

export class ApiClientError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
  }
}

export const getToken = () => {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

export const setToken = (token) => {
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Storage may be unavailable (private mode); the session still works in memory.
  }
};

export const clearToken = () => setToken(null);

async function request(path, { method = 'GET', body, auth = true } = {}) {
  if (!isApiMode) throw new ApiClientError('API mode is not configured.', 0);

  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiClientError('The server is unreachable. Please try again later.', 0);
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    // A non-JSON response still maps to a readable error below.
  }

  if (!response.ok || payload?.ok === false) {
    throw new ApiClientError(
      payload?.error || `Request failed (${response.status}).`,
      response.status,
    );
  }

  return payload?.data ?? null;
}

export const api = {
  get: (path, options) => request(path, options),
  post: (path, body, options) => request(path, { ...options, method: 'POST', body }),
  patch: (path, body, options) => request(path, { ...options, method: 'PATCH', body }),
  delete: (path, options) => request(path, { ...options, method: 'DELETE' }),
};
