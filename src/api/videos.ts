import { useAuthStore } from "../auth";
import { FALLBACK_VIDEOS } from "../fallback";
import type { Video } from "../store";
import { API_BASE } from "./config";

const VIDEOS_URL = `${API_BASE}/api/v0/videos`;

function headers(json = false): Record<string, string> {
	const token = useAuthStore.getState().token;
	const headers: Record<string, string> = {};
	if (json) {
		headers["Content-Type"] = "application/json";
	}
	if (token) {
		headers.Authorization = `Bearer ${token}`;
	}
	return headers;
}

async function checkAuth(response: Response): Promise<Response> {
	if (response.status === 401) {
		useAuthStore.getState().logout();
		throw new Error("session expired — sign in again");
	}
	return response;
}

// There is no backend: return the built-in list instead of calling the API.
// The original implementation is kept below, commented out.
export async function fetchVideos(): Promise<Video[]> {
	return FALLBACK_VIDEOS;
}

// export async function fetchVideos(): Promise<Video[]> {
// 	// 4-second timeout: if the server takes longer to respond, assume it's
// 	// struggling and bail out so the app can fall back to offline tapes.
// 	const controller = new AbortController();
// 	const timeoutId = setTimeout(() => controller.abort(), 4000);
// 	try {
// 		const response = await checkAuth(
// 			await fetch(VIDEOS_URL, { signal: controller.signal }),
// 		);
// 		if (!response.ok) {
// 			throw new Error(`Server responded with status: ${response.status}`);
// 		}
// 		return (await response.json()) as Video[];
// 	} finally {
// 		clearTimeout(timeoutId);
// 	}
// }

export async function createVideo(input: Video): Promise<Video> {
	const response = await checkAuth(
		await fetch(VIDEOS_URL, {
			method: "POST",
			headers: headers(true),
			body: JSON.stringify(input),
		}),
	);
	if (!response.ok) {
		throw new Error(`Server responded with status: ${response.status}`);
	}
	return (await response.json()) as Video;
}

export async function updateVideo(id: string, input: Video): Promise<Video> {
	const response = await checkAuth(
		await fetch(`${VIDEOS_URL}/${encodeURIComponent(id)}`, {
			method: "PATCH",
			headers: headers(true),
			body: JSON.stringify(input),
		}),
	);
	if (!response.ok) {
		throw new Error(`Server responded with status: ${response.status}`);
	}
	return (await response.json()) as Video;
}

export async function deleteVideo(id: string): Promise<void> {
	const response = await checkAuth(
		await fetch(`${VIDEOS_URL}/${encodeURIComponent(id)}`, {
			method: "DELETE",
			headers: headers(),
		}),
	);
	if (!response.ok) {
		throw new Error(`Server responded with status: ${response.status}`);
	}
}
