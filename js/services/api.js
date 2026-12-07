import { API_BASE } from '../config/env.js';
import { VERSION } from '../version.js';
import { getAuthToken } from '../utils/auth.js';

export async function fetchAPI(endpoint, options = {}) {
  const token = options.authToken === undefined ? await getAuthToken() : options.authToken;
  const { authToken, expectedStatus, ...requestOptions } = options;
  const url = `${API_BASE}${endpoint}?v=${VERSION}`;
  const res = await fetch(url, {
    cache: 'no-store',
    ...requestOptions,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...requestOptions.headers,
    },
  });
  const text = await res.text();
  if (!res.ok) {
    let errMsg = text;
    try { errMsg = JSON.parse(text).error || text; } catch (_) {}
    const err = new Error(errMsg);
    err.status = res.status;
    throw err;
  }
  if (expectedStatus !== undefined && res.status !== expectedStatus) {
    const err = new Error(`Respuesta inesperada del servicio: ${res.status}`);
    err.status = res.status;
    throw err;
  }
  try { return JSON.parse(text); } catch (_) { return text; }
}
