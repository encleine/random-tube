// Local dev runs the backend on its own origin (localhost:8090), but in the
// cloud the API is served from the same domain as the frontend. VITE_API_BASE
// always wins when set; otherwise dev defaults to the local backend and
// production builds stay same-origin.
export const API_BASE = (
	import.meta.env.VITE_API_BASE ??
	(import.meta.env.DEV ? "http://localhost:8090" : "")
).replace(/\/+$/, "");
