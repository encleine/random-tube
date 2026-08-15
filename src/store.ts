import { create } from "zustand";

export interface Video {
	id: string;
	label: string;
}

interface TvState {
	playlist: Video[];
	currentVideo: Video | null;
	channel: number;
	isPlaying: boolean;
	isPaused: boolean;
	isFlipping: boolean;
	hasBooted: boolean;
	flipLabel: string;
	volume: number;
	isMuted: boolean;
}

export const useTvStore = create<TvState>(() => ({
	playlist: [],
	currentVideo: null,
	channel: 1,
	isPlaying: true,
	isPaused: false,
	isFlipping: true,
	hasBooted: false,
	flipLabel: "-- TUNING IN --",
	volume: 30,
	isMuted: true,
}));
