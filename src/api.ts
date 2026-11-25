/**
 * Origin of the Express API: `VITE_API_URL` in a deployed build, and
 * http://localhost:5000 during local development. Uploaded dish photos are
 * served from the same origin.
 */
export const API_ORIGIN = (import.meta.env.VITE_API_URL?.trim() || 'http://localhost:5000').replace(/\/+$/, '')
