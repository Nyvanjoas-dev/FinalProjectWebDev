// Thin fetch wrapper for the optional EMFBAI Express API.
// When VITE_API_URL is empty, the app runs entirely in demo mode and this
// module is never used to make requests.

const configuredUrl = import.meta.env.VITE_API_URL;
const normalizedUrl = typeof configuredUrl === 'string' ? configuredUrl.trim() : '';

export const isApiMode = normalizedUrl.length > 0;

// Remove any trailing slashes so paths can be appended directly.
const baseUrl = normalizedUrl.replace(/\/+$/, '');

const TOKEN_KEY = 'emfbai_token';

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // Storage can be unavailable (private browsing); auth still works in memory.
  }
}

export function clearToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Nothing to clear when storage is unavailable.
  }
}

export class ApiClientError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
  }
}

async function request(method, path, body) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiClientError('The server could not be reached. Please try again.', 0);
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    // A non-JSON response is treated as an unexpected error below.
  }

  if (!response.ok) {
    const message =
      payload && typeof payload.error === 'string'
        ? payload.error
        : `The request failed (${response.status}).`;
    throw new ApiClientError(message, response.status);
  }

  if (!payload || payload.ok !== true) {
    const message = payload && typeof payload.error === 'string' ? payload.error : 'Unexpected server response.';
    throw new ApiClientError(message, response.status);
  }

  return payload.data;
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  patch: (path, body) => request('PATCH', path, body),
  delete: (path) => request('DELETE', path),
};
