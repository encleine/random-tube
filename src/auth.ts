import { create } from "zustand";
import { API_BASE } from "./api/config";

const STORAGE_KEY = "encleine-admin-auth";

interface PersistedAuth {
	token: string;
	email: string;
}

function loadPersisted(): PersistedAuth | null {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (!raw) return null;
		return JSON.parse(raw) as PersistedAuth;
	} catch {
		return null;
	}
}

function persist(token: string | null, email: string | null) {
	if (token) {
		localStorage.setItem(STORAGE_KEY, JSON.stringify({ token, email }));
	} else {
		localStorage.removeItem(STORAGE_KEY);
	}
}

interface AuthState {
	token: string | null;
	email: string | null;
	login: (email: string, password: string) => Promise<void>;
	logout: () => void;
}

const persisted = loadPersisted();

export const useAuthStore = create<AuthState>((set) => ({
	token: persisted?.token ?? null,
	email: persisted?.email ?? null,
	login: async (email, password) => {
		const response = await fetch(`${API_BASE}/api/v0/auth/login`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ email, password }),
		});
		if (!response.ok) {
			throw new Error(`login failed (${response.status})`);
		}
		const data = (await response.json()) as { token: string };
		set({ token: data.token, email });
		persist(data.token, email);
	},
	logout: () => {
		set({ token: null, email: null });
		persist(null, null);
	},
}));
