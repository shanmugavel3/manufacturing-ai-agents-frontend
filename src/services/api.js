/**
 * Backend address for every API call in the app (Maintenance Agent, Quality Agent, hub, WebSocket).
 *
 * Set VITE_API_BASE_URL to the backend address without /api:
 *   development (.env.development): http://localhost:8080
 *   production  (.env.production):  https://manufacturing-ai-agents-api-....azurewebsites.net
 * The older VITE_API_URL (with or without /api) is still accepted.
 *
 * Everything starting with VITE_ is built into the public JavaScript bundle: never put secrets here.
 */
const configured = (import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || 'http://localhost:8080')
  .trim().replace(/\/+$/, '');

export const API_BASE_URL = configured.replace(/\/api$/, '');
export const API_ROOT = `${API_BASE_URL}/api`;
export const HUB_API = `${API_ROOT}/hub`;          // Manufacturing AI Hub (Maintenance Agent, shared pages)
export const QUALITY_API = `${API_ROOT}/ag07`;     // Quality Agent workspace
export const WS_URL = `${HUB_API.replace(/^http/, 'ws')}/ws`;   // live updates (https -> wss)

/** fetch() that turns "backend unreachable" (network down, server stopped, CORS refused) into a clear error. */
export async function apiFetch(url, options) {
  try {
    return await fetch(url, options);
  } catch (error) {
    if (error?.name === 'AbortError') throw error;
    const failure = new Error(`Cannot reach the server at ${API_BASE_URL}. Check your connection, or try again in a moment.`);
    failure.status = 0;
    failure.cause = error;
    throw failure;
  }
}
